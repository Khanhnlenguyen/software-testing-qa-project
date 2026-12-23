import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { orderProgress, STATUS_LABELS } from '../../src/domain/order-status.mjs';
import { ORDER_ID, parseOrderId } from '../../src/domain/order-id.mjs';
import { fingerprintOf, orderIdFrom } from '../../src/orders/order-id.mjs';
import { pickup } from '../support/fixtures.mjs';

const createdAt = '2026-12-23T08:00:00.000Z';
const after = (seconds) => new Date(Date.parse(createdAt) + seconds * 1000);
const delivery = { createdAt, fulfilment: { method: 'delivery' } };
const atCounter = { createdAt, fulfilment: pickup };

describe('Hành trình của đơn hàng', () => {
  for (const [id, seconds, status] of [
    ['ST01', 0, 'received'],
    ['ST02', 29.999, 'received'],
    ['ST03', 30, 'preparing'],
    ['ST04', 89.999, 'preparing'],
    ['ST05', 90, 'delivering'],
    ['ST06', 179.999, 'delivering'],
    ['ST07', 180, 'completed'],
    ['ST08', 86_400, 'completed'],
  ])
    test(`${id} [RQ13] Sau ${seconds} giây đơn giao hàng ở trạng thái ${status}`, () => {
      const progress = orderProgress(delivery, after(seconds));
      assert.deepEqual([progress.status, progress.cancellable], [status, status === 'received']);
    });
  test('ST09 [RQ13] Đơn nhận tại quầy đi qua bước sẵn sàng thay cho đang giao', () => {
    assert.equal(orderProgress(atCounter, after(90)).status, 'ready');
    assert.deepEqual(
      orderProgress(atCounter, after(0)).stages.map((stage) => stage.status),
      ['received', 'preparing', 'ready', 'completed'],
    );
  });
  test('ST10 [RQ13] Mỗi bước có thời điểm dự kiến tính từ lúc đặt', () => {
    assert.deepEqual(orderProgress(delivery, after(0)).stages, [
      { status: 'received', at: '2026-12-23T08:00:00.000Z' },
      { status: 'preparing', at: '2026-12-23T08:00:30.000Z' },
      { status: 'delivering', at: '2026-12-23T08:01:30.000Z' },
      { status: 'completed', at: '2026-12-23T08:03:00.000Z' },
    ]);
  });
  test('ST11 [RQ13] Đơn đã hủy giữ nguyên trạng thái dù thời gian trôi qua', () => {
    const cancelledAt = after(10).toISOString();
    assert.deepEqual(orderProgress(delivery, after(500), cancelledAt), {
      status: 'cancelled',
      cancellable: false,
      stages: [
        { status: 'received', at: createdAt },
        { status: 'cancelled', at: cancelledAt },
      ],
    });
  });
  test('ST12 [RQ13] Đồng hồ chạy lùi không làm mất trạng thái', () => {
    assert.equal(orderProgress(delivery, after(-60)).status, 'received');
  });
  test('ST13 [RQ13] Mọi trạng thái đều có nhãn tiếng Việt', () => {
    const statuses = [delivery, atCounter].flatMap((order) =>
      orderProgress(order, after(0)).stages.map((stage) => stage.status),
    );
    for (const status of [...statuses, 'cancelled']) assert.ok(STATUS_LABELS[status], status);
  });
});

describe('Mã đơn hàng', () => {
  test('OI15 [RQ13] Máy chủ chỉ nhận đúng dạng mã, không nhận phần thừa ở hai đầu', () => {
    assert.ok(ORDER_ID.test('MOC-8SPK6-1MYBQ'));
    for (const id of ['XMOC-8SPK6-1MYBQ', 'MOC-8SPK6-1MYBQX', 'moc-8spk6-1mybq'])
      assert.ok(!ORDER_ID.test(id), id);
  });
  test('OI16 [RQ10] Dấu vân tay là 64 ký tự hex và đổi khi nội dung hoặc khóa đổi', async () => {
    const prints = await Promise.all([
      ...Array.from({ length: 50 }, (_, index) => fingerprintOf('khoa', { index })),
      fingerprintOf('khoa-khac', { index: 0 }),
    ]);
    for (const print of prints) assert.match(print, /^[0-9a-f]{64}$/);
    assert.equal(new Set(prints).size, 51);
  });
  test('OI01 [RQ13] Cùng khóa luôn cho cùng mã, khác khóa cho mã khác', async () => {
    const ids = await Promise.all(
      Array.from({ length: 5000 }, (_, index) => orderIdFrom(`khoa-giao-dich-${index}`)),
    );
    assert.equal(new Set(ids).size, 5000);
    assert.ok(ids.every((id) => ORDER_ID.test(id)));
    assert.equal(await orderIdFrom('khoa-giao-dich-0'), ids[0]);
  });
  test('OI02 [RQ13] Mã dùng đều cả 32 ký tự của bảng chữ cái', async () => {
    const counts = new Map();
    for (let index = 0; index < 3200; index++)
      for (const char of (await orderIdFrom(`mau-${index}`)).slice(4).replace('-', ''))
        counts.set(char, (counts.get(char) ?? 0) + 1);
    assert.equal(counts.size, 32);
    // Kỳ vọng 1000 lần mỗi ký tự, độ lệch chuẩn khoảng 31.
    for (const [char, count] of counts)
      assert.ok(Math.abs(count - 1000) < 160, `${char}: ${count}`);
  });
  for (const [id, typed] of [
    ['OI03', 'MOC-8SPK6-1MYBQ'],
    ['OI04', '  moc 8spk6 1mybq '],
    ['OI05', '8SPK61MYBQ'],
    ['OI06', 'MOC-8SPK6-LMYBQ'],
    ['OI07', 'moc-8spk6-imybq'],
  ])
    test(`${id} [RQ13] Hiểu mã gõ tay "${typed}"`, () => {
      assert.equal(parseOrderId(typed), 'MOC-8SPK6-1MYBQ');
    });
  test('OI08 [RQ13] Chữ O được hiểu là số 0, kể cả khi mã bắt đầu giống tiền tố', () => {
    assert.equal(parseOrderId('MOC-O0000-0000O'), 'MOC-00000-00000');
    assert.equal(parseOrderId('MOC2345678'), 'MOC-M0C23-45678');
  });
  for (const [id, typed] of [
    ['OI09', ''],
    ['OI10', 'MOC-00001'],
    ['OI11', 'MOC-8SPK6-1MYBQ9'],
    ['OI12', 'MOC-8SPK6-1MYBU'],
    ['OI13', '../../etc/passwd'],
    ['OI14', 'ABC-8SPK6-1MYBQ'],
  ])
    test(`${id} [RQ13] Từ chối mã không hợp lệ "${typed}"`, () => {
      assert.equal(parseOrderId(typed), null);
    });
});
