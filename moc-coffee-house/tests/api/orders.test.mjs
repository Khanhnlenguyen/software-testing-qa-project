import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import { customer, item, order, pickup } from '../support/fixtures.mjs';
import { startTestServer } from '../support/test-server.mjs';

describe('POST /api/orders', () => {
  let app;
  before(async () => (app = await startTestServer()));
  after(() => app.close());

  test('API19 [RQ05] Tạo đơn và bỏ qua số tiền do phía khách gửi lên', async () => {
    const { status, body } = await app.postOrder({ ...order(), total: 1, discount: 999999 });
    assert.equal(status, 201);
    assert.deepEqual(
      [body.subtotal, body.discount, body.shipping, body.total, body.mode],
      [90000, 9000, 15000, 96000, 'demo'],
    );
  });
  test('API20 [RQ05] Gửi lại cùng khóa nhận đúng đơn cũ', async () => {
    const key = randomUUID();
    const first = await app.postOrder(order(), { key });
    const again = await app.postOrder(order(), { key });
    assert.deepEqual([first.status, again.status], [201, 200]);
    assert.deepEqual(again.body, first.body);
  });
  test('API21 [RQ05] Cùng khóa khác nội dung bị từ chối', async () => {
    const key = randomUUID();
    await app.postOrder(order(), { key });
    const { status } = await app.postOrder(order({ items: [item({ qty: 3 })] }), { key });
    assert.equal(status, 409);
  });
  test('AP01 [RQ05] 20 yêu cầu đồng thời cùng khóa chỉ tạo một đơn', async () => {
    const key = randomUUID();
    const replies = await Promise.all(
      Array.from({ length: 20 }, () => app.postOrder(order(), { key })),
    );
    assert.equal(replies.filter((reply) => reply.status === 201).length, 1);
    assert.equal(new Set(replies.map((reply) => reply.body.id)).size, 1);
  });
  test('EX13 [RQ05] Tạo đơn nhận tại quầy không cần địa chỉ', async () => {
    const { status, body } = await app.postOrder(
      order({ customer: customer({ address: '' }), items: [item()], fulfilment: pickup }),
    );
    assert.equal(status, 201);
    assert.deepEqual([body.total, body.shipping, body.fulfilment], [40500, 0, pickup]);
  });
  test('EX14 [RQ05] Gửi lại đơn nhận tại quầy trả về cùng mã đơn', async () => {
    const key = randomUUID();
    const first = await app.postOrder(order({ fulfilment: pickup }), { key });
    const again = await app.postOrder(order({ fulfilment: pickup }), { key });
    assert.deepEqual([again.status, again.body.id], [200, first.body.id]);
  });
  test('EX15 [RQ05] Đổi điểm nhận với cùng khóa bị chặn', async () => {
    const key = randomUUID();
    await app.postOrder(order({ fulfilment: pickup }), { key });
    const other = order({ fulfilment: { method: 'pickup', storeId: 'garden' } });
    assert.equal((await app.postOrder(other, { key })).status, 409);
  });
  test('EX16 [RQ05] Từ chối điểm nhận không hợp lệ', async () => {
    const fake = order({ fulfilment: { method: 'pickup', storeId: 'fake' } });
    assert.equal((await app.postOrder(fake)).status, 422);
  });
  test('API22 [RQ04] Từ chối giỏ rỗng', async () => {
    const { status, body } = await app.postOrder(order({ items: [] }));
    assert.deepEqual([status, body.message], [422, 'Giỏ hàng đang trống.']);
  });
  test('API23 [RQ04] Từ chối điện thoại sai và chỉ rõ trường lỗi', async () => {
    const { status, body } = await app.postOrder(order({ customer: customer({ phone: 'abc' }) }));
    assert.equal(status, 422);
    assert.deepEqual(Object.keys(body.errors), ['phone']);
  });
  test('BN26 [RQ04] Thiếu items bị từ chối', async () => {
    assert.equal((await app.postOrder({ customer: customer() })).status, 422);
  });
  test('BN27 [RQ04] Ghi chú món vượt 120 ký tự bị từ chối', async () => {
    const long = order({ items: [item({ note: 'a'.repeat(121) })] });
    assert.equal((await app.postOrder(long)).status, 422);
  });
  test('AP02 [RQ04] Họ tên là đối tượng JSON bị từ chối', async () => {
    const { status, body } = await app.postOrder(
      order({ customer: customer({ name: { first: 'An' } }) }),
    );
    assert.equal(status, 422);
    assert.ok(body.errors.name);
  });
  test('AP03 [RQ02] Tách dòng để mua quá 10 ly cùng tùy chọn bị từ chối', async () => {
    const split = order({ items: [item({ qty: 10 }), item({ qty: 10 })] });
    assert.equal((await app.postOrder(split)).status, 422);
  });
  for (const [id, key, status] of [
    ['AP04', 'a'.repeat(7), 400],
    ['AP05', 'a'.repeat(8), 201],
    ['AP06', 'a'.repeat(100), 201],
    ['AP07', 'a'.repeat(101), 400],
  ])
    test(`${id} [RQ05] Khóa giao dịch dài ${key.length} ký tự trả về ${status}`, async () => {
      assert.equal((await app.postOrder(order(), { key })).status, status);
    });
  test('AP08 [RQ10] Phản hồi không trả lại thông tin cá nhân', async () => {
    const { body } = await app.postOrder(order());
    const text = JSON.stringify(body);
    for (const value of Object.values(customer()).filter(Boolean)) assert.ok(!text.includes(value));
  });
});

describe('Theo dõi và hủy đơn qua API', () => {
  let app;
  let current = Date.parse('2026-12-23T08:00:00.000Z');
  before(async () => (app = await startTestServer({ now: () => new Date(current) })));
  after(() => app.close());

  const read = async (response) => ({ status: response.status, body: await response.json() });
  const find = async (id) => read(await app.get(`/api/orders/${id}`));
  const cancel = async (id) => read(await app.get(`/api/orders/${id}/cancel`, { method: 'POST' }));

  test('AP34 [RQ13] Tra đơn bằng mã nhận đúng nội dung vừa đặt', async () => {
    const { body } = await app.postOrder(order());
    assert.deepEqual(await find(body.id), { status: 200, body });
  });
  test('AP35 [RQ13] Đơn đi trọn hành trình theo thời gian', async () => {
    const { body } = await app.postOrder(order());
    const seen = [];
    for (const seconds of [0, 30, 60, 90]) {
      current += seconds * 1000;
      seen.push((await find(body.id)).body.status);
    }
    assert.deepEqual(seen, ['received', 'preparing', 'delivering', 'completed']);
  });
  test('AP36 [RQ13] Hủy đơn mới, hủy lại vẫn trả 200', async () => {
    const { body } = await app.postOrder(order());
    const first = await cancel(body.id);
    assert.deepEqual([first.status, first.body.status], [200, 'cancelled']);
    assert.deepEqual(await cancel(body.id), first);
  });
  test('AP37 [RQ13] Hủy đơn đang pha trả 409', async () => {
    const { body } = await app.postOrder(order());
    current += 30_000;
    assert.deepEqual(await cancel(body.id), {
      status: 409,
      body: { message: 'Đơn đã được pha chế nên không thể hủy.' },
    });
  });
  test('AP38 [RQ13] Mã không tồn tại và mã sai dạng đều trả 404 giống nhau', async () => {
    const missing = { status: 404, body: { message: 'Không tìm thấy đơn hàng.' } };
    for (const id of ['MOC-00000-00000', 'MOC-1', '..%2f..%2fpackage.json', '__proto__']) {
      assert.deepEqual(await find(id), missing, id);
      assert.deepEqual(await cancel(id), missing, id);
    }
  });
  test('AP39 [RQ03] Máy chủ từ chối CHIEU20 ngoài khung giờ dù trình duyệt vẫn gửi', async () => {
    current = Date.parse('2026-12-23T17:00:00+07:00');
    const tea = order({ items: [item({ id: 'tea' })], promo: 'CHIEU20' });
    const { status, body } = await app.postOrder(tea);
    assert.deepEqual(
      [status, body.message],
      [422, 'CHIEU20 chỉ áp dụng từ 14:00 đến trước 17:00.'],
    );
  });
});
