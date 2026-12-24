import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as fc from 'fast-check';
import { products } from '../../src/domain/catalog.mjs';
import {
  arrivalOdds,
  deliver,
  drawLuck,
  MAX_RETRIES,
  tally,
  TIMEOUT_MS,
} from '../../src/domain/network/simulator.mjs';
import { createOrderService } from '../../src/orders/order-service.mjs';
import { order } from '../support/fixtures.mjs';

const attempt = (requestLost, responseLost, outbound = 200, inbound = 300) => ({
  requestLost,
  responseLost,
  outbound,
  inbound,
});
/** Máy chủ giả nhớ các khóa đã gặp, đủ để kiểm tra riêng phần đường truyền. */
function fakeServer() {
  const seen = new Map();
  return async (key) => {
    const created = !seen.has(key);
    if (created) seen.set(key, { id: `don-${seen.size + 1}`, total: 100 });
    return { created, order: seen.get(key) };
  };
}
const send = (luck, keyFor = () => 'khoa') => deliver({ luck, keyFor, place: fakeServer() });
const types = ({ events }) => events.map(({ type }) => type);
const luckOf = fc.array(
  fc.record({
    requestLost: fc.boolean(),
    responseLost: fc.boolean(),
    outbound: fc.integer({ min: 180, max: 800 }),
    inbound: fc.integer({ min: 180, max: 800 }),
  }),
  { minLength: 1, maxLength: MAX_RETRIES + 1 },
);

function mulberry(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

describe('Mô phỏng đường truyền rớt gói', () => {
  test('NW01 [RQ20] Mạng tốt: một lần gửi, một đơn, có xác nhận', async () => {
    const run = await send([attempt(false, false), attempt(false, false)]);
    assert.deepEqual(types(run), ['send', 'arrive', 'reply', 'confirm']);
    assert.deepEqual([run.confirmed, run.orders.length, run.duration], [true, 1, 500]);
  });
  test('NW02 [RQ20] Rớt yêu cầu: máy chủ chưa ghi gì, lần sau mới ghi', async () => {
    const run = await send([attempt(true, false), attempt(false, false)]);
    assert.deepEqual(types(run), [
      'send',
      'request-lost',
      'timeout',
      'send',
      'arrive',
      'reply',
      'confirm',
    ]);
    assert.deepEqual([run.orders.length, run.duration], [1, TIMEOUT_MS + 500]);
    assert.ok(Math.abs(run.events[1].at - 110) < 1e-9);
    assert.equal(run.events[0].until, run.events[1].at);
  });
  test('NW03 [RQ20] Rớt câu trả lời: giữ khóa thì lần gửi lại nhận về đơn cũ', async () => {
    const run = await send([attempt(false, true), attempt(false, false)]);
    const arrivals = run.events.filter(({ type }) => type === 'arrive');
    assert.deepEqual(
      arrivals.map(({ created }) => created),
      [true, false],
    );
    assert.equal(arrivals[0].order.id, arrivals[1].order.id);
    assert.deepEqual([run.confirmed, run.orders.length], [true, 1]);
    const lost = run.events.find(({ type }) => type === 'response-lost');
    assert.ok(Math.abs(lost.at - 365) < 1e-9);
  });
  test('NW04 [RQ20] Rớt câu trả lời: đổi khóa mỗi lần gửi thì sinh đơn trùng', async () => {
    const run = await send(
      [attempt(false, true), attempt(false, false)],
      (index) => `khoa-${index}`,
    );
    assert.equal(run.orders.length, 2);
    assert.notEqual(run.orders[0].id, run.orders[1].id);
  });
  test('NW05 [RQ20] Hết lượt gửi mà chưa có xác nhận thì dừng và báo chưa xác nhận', async () => {
    const run = await send([attempt(true, true), attempt(false, true)]);
    assert.deepEqual(types(run).slice(-1), ['give-up']);
    assert.deepEqual([run.confirmed, run.orders.length, run.duration], [false, 1, 2 * TIMEOUT_MS]);
  });
  test('NW06 [RQ20] Với dịch vụ đơn hàng thật, giữ khóa thì không bao giờ quá một đơn', async () => {
    await fc.assert(
      fc.asyncProperty(luckOf, fc.uuid(), async (luck, session) => {
        const service = createOrderService({ products });
        const place = (key) => service.place(key, order());
        const arrivals = luck.findIndex((one) => !one.requestLost && !one.responseLost);
        const used = arrivals < 0 ? luck : luck.slice(0, arrivals + 1);
        const reached = used.filter((one) => !one.requestLost).length;
        const keyed = await deliver({ luck, place, keyFor: () => session });
        const unkeyed = await deliver({ luck, place, keyFor: (index) => `${session}-${index}` });
        assert.equal(keyed.orders.length, Math.min(1, reached));
        assert.equal(unkeyed.orders.length, reached);
        assert.equal(keyed.confirmed, arrivals >= 0);
      }),
      { numRuns: 60 },
    );
  });
  test('NW07 [RQ20] Mốc thời gian không bao giờ lùi và mọi gói đều tới sau khi gửi', async () => {
    await fc.assert(
      fc.asyncProperty(luckOf, async (luck) => {
        const { events, duration } = await send(luck);
        for (const [index, event] of events.entries()) {
          if (index) assert.ok(event.at >= events[index - 1].at);
          if (event.until) assert.ok(event.until > event.at);
        }
        assert.equal(duration, events.at(-1).at);
      }),
    );
  });
  test('NW08 [RQ20] Phân phối lý thuyết khớp phép liệt kê mọi khả năng', () => {
    for (const loss of [0, 0.1, 0.35, 0.6])
      for (const retries of [0, 1, 2, 3]) {
        const expected = new Array(retries + 2).fill(0);
        const rounds = retries + 1;
        for (let mask = 0; mask < 4 ** rounds; mask++) {
          let chance = 1;
          let orders = 0;
          let finished = false;
          for (let round = 0; round < rounds; round++) {
            const bits = Math.floor(mask / 4 ** round) % 4;
            const [requestLost, responseLost] = [bits & 1, bits & 2];
            chance *= (requestLost ? loss : 1 - loss) * (responseLost ? loss : 1 - loss);
            if (finished || requestLost) continue;
            orders++;
            finished = !responseLost;
          }
          expected[orders] += chance;
        }
        const actual = arrivalOdds({ loss, retries });
        assert.equal(actual.length, expected.length);
        for (const [index, chance] of expected.entries())
          assert.ok(Math.abs(actual[index] - chance) < 1e-12, `${loss} ${retries} ${index}`);
      }
  });
  test('NW09 [RQ20] Mô phỏng 20.000 khách lệch lý thuyết không quá 4 độ lệch chuẩn', () => {
    const random = mulberry(20261224);
    const settings = { loss: 0.3, retries: 3 };
    const customers = 20_000;
    const counts = Array.from({ length: customers }, () => {
      let arrivals = 0;
      for (const { requestLost, responseLost } of drawLuck({ ...settings, random })) {
        if (requestLost) continue;
        arrivals++;
        if (!responseLost) break;
      }
      return arrivals;
    });
    const table = tally(counts);
    for (const [index, chance] of arrivalOdds(settings).entries()) {
      const spread = Math.sqrt(customers * chance * (1 - chance));
      assert.ok(Math.abs((table[index] ?? 0) - customers * chance) < 4 * spread, `cột ${index}`);
    }
  });
  test('NW10 [RQ20] Vận mạng đủ số lần gửi và thời gian đi nằm trong khoảng cho phép', () => {
    const [fast] = drawLuck({ loss: 0, retries: 0, random: () => 0 });
    assert.deepEqual(fast, attempt(false, false, 180, 180));
    const [slow] = drawLuck({ loss: 0.5, retries: 0, random: () => 0.5 });
    assert.deepEqual(slow, attempt(false, false, 490, 490));
    const lost = drawLuck({ loss: 0.5, retries: 4, random: () => 0.49 });
    assert.equal(lost.length, 5);
    assert.ok(lost.every((one) => one.requestLost && one.responseLost));
    assert.equal(drawLuck({ loss: 0.2, retries: 1 }).length, 2);
  });
  for (const [id, title, settings, message] of [
    ['NW11', 'tỉ lệ rớt âm', { loss: -0.01, retries: 1 }, /Tỉ lệ rớt gói/],
    ['NW12', 'tỉ lệ rớt bằng 1', { loss: 1, retries: 1 }, /Tỉ lệ rớt gói/],
    ['NW13', 'tỉ lệ rớt không phải số', { loss: NaN, retries: 1 }, /Tỉ lệ rớt gói/],
    ['NW14', 'số lần gửi lại âm', { loss: 0, retries: -1 }, /từ 0 đến 5/],
    ['NW15', 'số lần gửi lại vượt 5', { loss: 0, retries: 6 }, /từ 0 đến 5/],
    ['NW16', 'số lần gửi lại lẻ', { loss: 0, retries: 1.5 }, /từ 0 đến 5/],
  ])
    test(`${id} [RQ20] Từ chối ${title}`, () => {
      assert.throws(() => drawLuck(settings), { name: 'RangeError', message });
      assert.throws(() => arrivalOdds(settings), { name: 'RangeError', message });
    });
  test('NW17 [RQ20] Nhận cả hai đầu của khoảng cho phép', () => {
    assert.deepEqual(arrivalOdds({ loss: 0, retries: 0 }), [0, 1]);
    assert.equal(drawLuck({ loss: 0, retries: MAX_RETRIES }).length, 6);
  });
  test('NW18 [RQ20] Bảng đếm giữ chỗ cho giá trị không xuất hiện', () => {
    assert.deepEqual(tally([1, 1, 3]), [0, 2, 0, 1]);
    assert.deepEqual(tally([]), []);
  });
});
