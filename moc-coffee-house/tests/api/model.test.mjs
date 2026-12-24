import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { describe, test } from 'node:test';
import * as fc from 'fast-check';
import { item, order, pickup } from '../support/fixtures.mjs';
import { startTestServer } from '../support/test-server.mjs';

/**
 * Mô hình rút gọn của hệ thống: chỉ nhớ mỗi khóa đã tạo đơn nào, lúc nào, hủy chưa.
 * Mốc thời gian chép từ đặc tả, không lấy từ mã nguồn, để hai bên kiểm tra lẫn nhau.
 */
function expectedStatus({ placedAt, cancelled, method }, now) {
  if (cancelled) return 'cancelled';
  const seconds = (now - placedAt) / 1000;
  if (seconds < 30) return 'received';
  if (seconds < 90) return 'preparing';
  if (seconds < 180) return method === 'pickup' ? 'ready' : 'delivering';
  return 'completed';
}
const bodyOf = (method, qty = 1) =>
  order({
    items: [item({ qty })],
    promo: '',
    fulfilment: method === 'pickup' ? pickup : { method: 'delivery' },
  });

class Command {
  check(model) {
    return this.pick === undefined || model.orders.length > 0;
  }
  target(model) {
    return model.orders[this.pick % model.orders.length];
  }
  toString() {
    return `${this.constructor.name}(${JSON.stringify(Object.values(this))})`;
  }
}

class Place extends Command {
  constructor(method) {
    super();
    this.method = method;
  }
  async run(model, { app }) {
    const key = randomUUID();
    const { status, body } = await app.postOrder(bodyOf(this.method), { key });
    assert.equal(status, 201);
    assert.ok(model.orders.every(({ id }) => id !== body.id));
    model.orders.push({
      key,
      id: body.id,
      placedAt: model.now,
      cancelled: false,
      method: this.method,
    });
  }
}

class Resend extends Command {
  constructor(pick) {
    super();
    this.pick = pick;
  }
  async run(model, { app }) {
    const known = this.target(model);
    const { status, body } = await app.postOrder(bodyOf(known.method), { key: known.key });
    assert.deepEqual(
      [status, body.id, body.status],
      [200, known.id, expectedStatus(known, model.now)],
    );
  }
}

class ReuseKey extends Command {
  constructor(pick) {
    super();
    this.pick = pick;
  }
  async run(model, { app }) {
    const known = this.target(model);
    const { status } = await app.postOrder(bodyOf(known.method, 2), { key: known.key });
    assert.equal(status, 409);
  }
}

class Cancel extends Command {
  constructor(pick) {
    super();
    this.pick = pick;
  }
  async run(model, { app }) {
    const known = this.target(model);
    const allowed = ['received', 'cancelled'].includes(expectedStatus(known, model.now));
    const response = await app.get(`/api/orders/${known.id}/cancel`, { method: 'POST' });
    assert.equal(response.status, allowed ? 200 : 409);
    if (allowed) known.cancelled = true;
  }
}

class Look extends Command {
  constructor(pick) {
    super();
    this.pick = pick;
  }
  async run(model, { app }) {
    const known = this.target(model);
    const body = await (await app.get(`/api/orders/${known.id}`)).json();
    const status = expectedStatus(known, model.now);
    assert.deepEqual([body.status, body.cancellable], [status, status === 'received']);
  }
}

class Wait extends Command {
  constructor(seconds) {
    super();
    this.seconds = seconds;
  }
  async run(model, { clock }) {
    model.now += this.seconds * 1000;
    clock.now = model.now;
  }
}

const pick = fc.nat({ max: 20 });
const commands = fc.commands(
  [
    fc.constantFrom('delivery', 'pickup').map((method) => new Place(method)),
    pick.map((value) => new Resend(value)),
    pick.map((value) => new ReuseKey(value)),
    pick.map((value) => new Cancel(value)),
    pick.map((value) => new Look(value)),
    // Nghiêng về các mốc 30, 90, 180 giây, nơi trạng thái đổi.
    fc.constantFrom(1, 29, 30, 31, 59, 60, 90, 180).map((seconds) => new Wait(seconds)),
  ],
  { maxCommands: 24 },
);

describe('Kiểm thử dựa trên mô hình', () => {
  test('MB01 [RQ13] Mọi chuỗi đặt, gửi lại, hủy, tra cứu và chờ đều khớp mô hình', async () => {
    const start = Date.parse('2026-12-24T03:00:00.000Z');
    const clock = { now: start };
    const app = await startTestServer({ now: () => new Date(clock.now) });
    try {
      await fc.assert(
        fc.asyncProperty(commands, async (sequence) => {
          clock.now = start;
          const setup = () => ({ model: { orders: [], now: start }, real: { app, clock } });
          await fc.asyncModelRun(setup, sequence);
        }),
        { numRuns: 60 },
      );
    } finally {
      await app.close();
    }
  });
});
