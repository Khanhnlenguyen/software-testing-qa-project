import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { products } from '../../src/domain/catalog.mjs';
import { createBlobStore } from '../../src/orders/blob-store.mjs';
import { createMemoryStore } from '../../src/orders/memory-store.mjs';
import { createOrderService } from '../../src/orders/order-service.mjs';
import { createFakeBlobs } from '../support/fake-blobs.mjs';
import { customer, item, order } from '../support/fixtures.mjs';

/** Dịch vụ với đồng hồ điều khiển được từ ca kiểm thử. */
function service({ store = createMemoryStore(), start = '2026-12-23T08:00:00.000Z' } = {}) {
  let current = Date.parse(start);
  const orders = createOrderService({ products, store, now: () => new Date(current) });
  return Object.assign(orders, { store, wait: (seconds) => (current += seconds * 1000) });
}
const matcha = order({ items: [item({ id: 'matcha' })], promo: 'CHIEU20' });

describe('Dịch vụ đơn hàng', () => {
  test('UN29 [RQ05] Đơn trả về đủ trường, đúng ưu đãi và thời điểm của đồng hồ', async () => {
    const { created, order: placed } = await service().place('khoa-0001', order());
    assert.equal(created, true);
    assert.match(placed.id, /^MOC-[0-9A-Z]{5}-[0-9A-Z]{5}$/);
    assert.deepEqual(
      { ...placed, id: '', stages: placed.stages.length },
      {
        id: '',
        units: 2,
        subtotal: 90_000,
        discount: 9_000,
        shipping: 15_000,
        total: 96_000,
        promo: 'MOC10',
        items: [{ id: 'coffee', size: 'M', sugar: '50', ice: '100', qty: 2 }],
        createdAt: '2026-12-23T08:00:00.000Z',
        mode: 'demo',
        fulfilment: { method: 'delivery' },
        status: 'received',
        cancellable: true,
        stages: 4,
      },
    );
  });
  test('UN47 [RQ05] Không truyền đồng hồ thì dùng giờ hệ thống', async () => {
    const started = Date.now();
    const { order: placed } = await createOrderService({ products }).place('khoa-0001', order());
    const createdAt = Date.parse(placed.createdAt);
    assert.ok(createdAt >= started && createdAt <= Date.now());
  });
  test('UN30 [RQ05] Gửi lại cùng khóa nhận đúng đơn cũ', async () => {
    const orders = service();
    const first = await orders.place('khoa-0001', order());
    const again = await orders.place('khoa-0001', order());
    assert.deepEqual([first.created, again.created], [true, false]);
    assert.deepEqual(again.order, first.order);
    assert.equal(orders.store.size, 1);
  });
  test('UN31 [RQ05] Cùng khóa nhưng khác nội dung là xung đột', async () => {
    const orders = service();
    await orders.place('khoa-0001', order());
    await assert.rejects(orders.place('khoa-0001', order({ items: [item({ qty: 3 })] })), {
      name: 'IdempotencyConflictError',
      message: 'Khóa giao dịch đã được dùng cho nội dung khác.',
    });
  });
  test('UN33 [RQ05] Đơn bị từ chối không chiếm khóa', async () => {
    const orders = service();
    await assert.rejects(orders.place('khoa-0001', order({ items: [] })), (error) => {
      assert.equal(error.message, 'Giỏ hàng đang trống.');
      assert.ok(!('errors' in error));
      return true;
    });
    assert.equal((await orders.place('khoa-0001', order())).created, true);
  });
  test('UN36 [RQ04] Khách không hợp lệ bị chặn với lỗi của từng trường', async () => {
    await assert.rejects(
      service().place('khoa-0001', order({ customer: customer({ phone: '1' }) })),
      {
        name: 'BusinessRuleError',
        message: 'Nhập 10 chữ số, bắt đầu bằng 0.',
        errors: { phone: 'Nhập 10 chữ số, bắt đầu bằng 0.' },
      },
    );
  });
  test('UN38 [RQ05] Không gửi mã ưu đãi thì đơn không được giảm giá', async () => {
    const { order: placed } = await service().place('khoa-0001', order({ promo: undefined }));
    assert.deepEqual([placed.discount, placed.promo], [0, '']);
  });
  test('UN39 [RQ05] Items không phải mảng bị từ chối với thông báo rõ ràng', async () => {
    await assert.rejects(service().place('khoa-0001', order({ items: 'coffee' })), {
      name: 'BusinessRuleError',
      message: 'Giỏ hàng không hợp lệ.',
    });
  });
  test('UN40 [RQ05] Đơn đặt lúc 16:59 với CHIEU20 vẫn gửi lại được sau 17:00', async () => {
    const orders = service({ start: '2026-12-23T16:59:30+07:00' });
    const first = await orders.place('khoa-0001', matcha);
    orders.wait(60);
    const again = await orders.place('khoa-0001', matcha);
    assert.deepEqual([again.created, again.order.id], [false, first.order.id]);
    await assert.rejects(orders.place('khoa-0002', matcha), { name: 'BusinessRuleError' });
  });
  test('UN41 [RQ10] Kho đơn không chứa tên, điện thoại, địa chỉ hay ghi chú', async () => {
    const blobs = createFakeBlobs();
    const orders = service({ store: createBlobStore(blobs) });
    const secret = customer({ name: 'Trần Bí Mật', note: 'gọi cổng sau' });
    await orders.place(
      'khoa-0001',
      order({ customer: secret, items: [item({ note: 'cho bé Na' })] }),
    );
    const stored = [...blobs.entries.values()].join();
    for (const value of [...Object.values(secret), 'cho bé Na', 'khoa-0001'])
      assert.ok(!stored.includes(value), value);
  });
});

describe('Hủy đơn', () => {
  test('UN42 [RQ13] Hủy được ngay trước mốc pha chế', async () => {
    const orders = service();
    const { id } = (await orders.place('khoa-0001', order())).order;
    orders.wait(29.999);
    const cancelled = await orders.cancel(id);
    assert.deepEqual([cancelled.status, cancelled.cancellable], ['cancelled', false]);
    orders.wait(600);
    assert.equal((await orders.find(id)).status, 'cancelled');
  });
  test('UN43 [RQ13] Không hủy được từ đúng mốc pha chế', async () => {
    const orders = service();
    const { id } = (await orders.place('khoa-0001', order())).order;
    orders.wait(30);
    await assert.rejects(orders.cancel(id), {
      name: 'CancellationError',
      message: 'Đơn đã được pha chế nên không thể hủy.',
    });
    assert.equal((await orders.find(id)).status, 'preparing');
  });
  test('UN44 [RQ13] Hủy lần hai trả về cùng kết quả, giữ thời điểm hủy đầu tiên', async () => {
    const orders = service();
    const { id } = (await orders.place('khoa-0001', order())).order;
    const first = await orders.cancel(id);
    orders.wait(600);
    assert.deepEqual(await orders.cancel(id), first);
  });
  test('UN45 [RQ13] Tìm và hủy mã không tồn tại trả về null', async () => {
    assert.equal(await service().find('MOC-00000-00000'), null);
    assert.equal(await service().cancel('MOC-00000-00000'), null);
  });
});

/** Hai kho phải có cùng hành vi, nên chạy cùng một bộ ca. */
for (const [name, prefix, createStore] of [
  ['bộ nhớ', 'KV0', () => createMemoryStore()],
  ['Netlify Blobs', 'KV1', () => createBlobStore(createFakeBlobs())],
])
  describe(`Kho đơn ${name}`, () => {
    const record = { fingerprint: 'f', order: { id: 'A', createdAt: '2026-12-23T08:00:00.000Z' } };

    test(`${prefix}1 [RQ05] Kho ${name} trả null khi không có đơn`, async () => {
      assert.equal(await createStore().get('A'), null);
    });
    test(`${prefix}2 [RQ05] Kho ${name} không ghi đè đơn đã có`, async () => {
      const store = createStore();
      assert.equal(await store.create('A', record), true);
      assert.equal(await store.create('A', { fingerprint: 'khác', order: {} }), false);
      assert.deepEqual(await store.get('A'), { ...record, cancelledAt: null });
    });
    test(`${prefix}3 [RQ05] 20 lệnh tạo đồng thời trên kho ${name} chỉ một lệnh thắng`, async () => {
      const store = createStore();
      const results = await Promise.all(
        Array.from({ length: 20 }, () => store.create('A', record)),
      );
      assert.equal(results.filter(Boolean).length, 1);
    });
    test(`${prefix}4 [RQ13] Kho ${name} giữ thời điểm hủy đầu tiên`, async () => {
      const store = createStore();
      await store.create('A', record);
      await store.cancel('A', '2026-12-23T08:00:10.000Z');
      await store.cancel('A', '2026-12-23T08:00:20.000Z');
      assert.equal((await store.get('A')).cancelledAt, '2026-12-23T08:00:10.000Z');
    });
  });

describe('Giới hạn và dọn dẹp kho đơn', () => {
  test('UN32 [RQ08] Kho bộ nhớ có giới hạn và bỏ đơn cũ nhất trước', async () => {
    const store = createMemoryStore({ maxOrders: 2 });
    for (const id of ['A', 'B', 'C']) await store.create(id, { order: { id } });
    assert.equal(store.size, 2);
    assert.equal(await store.get('A'), null);
    assert.ok(await store.get('C'));
    await store.cancel('A', '2026-12-23T08:00:00.000Z');
    assert.equal(store.size, 2);
  });
  test('UN46 [RQ10] Dọn kho xóa đúng đơn quá hạn cùng lệnh hủy của nó', async () => {
    const blobs = createFakeBlobs();
    const store = createBlobStore(blobs);
    const add = (id, createdAt) => store.create(id, { order: { id, createdAt } });
    await add('CU', '2026-12-22T07:59:59.999Z');
    await add('VUA', '2026-12-22T08:00:00.000Z');
    await add('MOI', '2026-12-23T07:00:00.000Z');
    await store.cancel('CU', '2026-12-22T08:00:05.000Z');
    await store.cancel('MOI', '2026-12-23T07:00:05.000Z');
    assert.equal(await store.purge(new Date('2026-12-22T08:00:00.000Z')), 1);
    assert.deepEqual([...blobs.entries.keys()].sort(), [
      'cancelled/MOI',
      'orders/MOI',
      'orders/VUA',
    ]);
  });
});
