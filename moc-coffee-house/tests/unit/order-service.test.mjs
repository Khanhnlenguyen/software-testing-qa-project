import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { products } from '../../src/domain/catalog.mjs';
import { createOrderService } from '../../src/orders/order-service.mjs';
import { customer, item, order } from '../support/fixtures.mjs';

const service = (options) => createOrderService({ products, ...options });

describe('Dịch vụ đơn hàng', () => {
  test('UN29 [RQ05] Mã đơn tăng dần và thời điểm lấy từ đồng hồ được truyền vào', () => {
    const orders = service({ now: () => new Date('2026-12-23T00:00:00Z') });
    assert.equal(orders.place('khoa-0001', order()).order.id, 'MOC-00001');
    const second = orders.place('khoa-0002', order()).order;
    assert.equal(second.id, 'MOC-00002');
    assert.equal(second.createdAt, '2026-12-23T00:00:00.000Z');
  });
  test('UN30 [RQ05] Gửi lại cùng khóa không tạo đơn mới', () => {
    const orders = service();
    const first = orders.place('khoa-0001', order());
    const again = orders.place('khoa-0001', order());
    assert.deepEqual([first.created, again.created], [true, false]);
    assert.equal(again.order, first.order);
    assert.equal(orders.size, 1);
  });
  test('UN31 [RQ05] Cùng khóa nhưng khác nội dung là xung đột', () => {
    const orders = service();
    orders.place('khoa-0001', order());
    assert.throws(() => orders.place('khoa-0001', order({ items: [item({ qty: 3 })] })), {
      name: 'IdempotencyConflictError',
      message: 'Khóa giao dịch đã được dùng cho nội dung khác.',
    });
  });
  test('UN32 [RQ08] Kho khóa có giới hạn và bỏ khóa cũ nhất', () => {
    const orders = service({ maxKeys: 2 });
    for (const key of ['khoa-0001', 'khoa-0002', 'khoa-0003']) orders.place(key, order());
    assert.equal(orders.size, 2);
    assert.equal(orders.place('khoa-0003', order()).created, false);
    assert.equal(orders.place('khoa-0001', order()).created, true);
  });
  test('UN33 [RQ05] Đơn bị từ chối không chiếm khóa', () => {
    const orders = service();
    assert.throws(() => orders.place('khoa-0001', order({ items: [] })), {
      message: 'Giỏ hàng đang trống.',
    });
    assert.equal(orders.place('khoa-0001', order()).created, true);
  });
  test('UN36 [RQ04] Khách không hợp lệ bị chặn với lỗi của từng trường', () => {
    assert.throws(
      () => service().place('khoa-0001', order({ customer: customer({ phone: '1' }) })),
      {
        name: 'BusinessRuleError',
        message: 'Nhập 10 chữ số, bắt đầu bằng 0.',
        errors: { phone: 'Nhập 10 chữ số, bắt đầu bằng 0.' },
      },
    );
  });
  test('UN37 [RQ05] Đơn trả về đủ trường và áp dụng đúng ưu đãi', () => {
    const { order: placed } = service({ now: () => new Date(0) }).place('khoa-0001', order());
    assert.deepEqual(placed, {
      id: 'MOC-00001',
      units: 2,
      subtotal: 90000,
      discount: 9000,
      shipping: 15000,
      total: 96000,
      createdAt: '1970-01-01T00:00:00.000Z',
      mode: 'local-demo',
      fulfilment: { method: 'delivery' },
      status: 'received',
    });
  });
  test('UN38 [RQ05] Không gửi mã ưu đãi thì đơn không được giảm giá', () => {
    const { order: placed } = service().place('khoa-0001', order({ promo: undefined }));
    assert.equal(placed.discount, 0);
  });
});
