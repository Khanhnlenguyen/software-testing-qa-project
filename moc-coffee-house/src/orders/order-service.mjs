import { BusinessRuleError } from '../domain/errors.mjs';
import { orderProgress } from '../domain/order-status.mjs';
import { normalizePromo } from '../domain/promotions.mjs';
import {
  calculateCartTotals,
  normalizeCartItem,
  normalizeFulfilment,
  validateCustomer,
} from '../domain/shop-logic.mjs';
import { createMemoryStore } from './memory-store.mjs';
import { fingerprintOf, orderIdFrom } from './order-id.mjs';

export class IdempotencyConflictError extends Error {
  constructor() {
    super('Khóa giao dịch đã được dùng cho nội dung khác.');
    this.name = 'IdempotencyConflictError';
  }
}

export class CancellationError extends Error {
  constructor() {
    super('Đơn đã được pha chế nên không thể hủy.');
    this.name = 'CancellationError';
  }
}

function normalizeRequest(body, products) {
  const fulfilment = normalizeFulfilment(body.fulfilment);
  const customer = validateCustomer(body.customer, fulfilment);
  if (!customer.valid)
    throw new BusinessRuleError(Object.values(customer.errors)[0], customer.errors);
  if (!Array.isArray(body.items)) throw new BusinessRuleError('Giỏ hàng không hợp lệ.');
  if (!body.items.length) throw new BusinessRuleError('Giỏ hàng đang trống.');
  return {
    customer: customer.value,
    items: body.items.map((item) => normalizeCartItem(item, products)),
    promo: normalizePromo(body.promo ?? ''),
    fulfilment,
  };
}

/** Nghiệp vụ đơn hàng. Không biết đơn nằm ở bộ nhớ hay trên đám mây. */
export function createOrderService({
  products,
  store = createMemoryStore(),
  now = () => new Date(),
}) {
  const view = ({ order, cancelledAt }) => ({
    ...order,
    ...orderProgress(order, now(), cancelledAt),
  });

  function replay(record, fingerprint) {
    if (record.fingerprint !== fingerprint) throw new IdempotencyConflictError();
    return { created: false, order: view(record) };
  }

  return {
    async place(key, body) {
      const request = normalizeRequest(body, products);
      const [id, fingerprint] = await Promise.all([orderIdFrom(key), fingerprintOf(key, request)]);
      // Tra đơn cũ trước khi tính giá: đơn CHIEU20 đặt lúc 16:59 phải gửi lại được lúc 17:01.
      const existing = await store.get(id);
      if (existing) return replay(existing, fingerprint);

      const placedAt = now();
      const { items, promo, fulfilment } = request;
      const totals = calculateCartTotals(items, products, promo, fulfilment, placedAt);
      const order = {
        id,
        units: totals.units,
        subtotal: totals.subtotal,
        discount: totals.discount,
        shipping: totals.shipping,
        total: totals.total,
        promo,
        items: items.map((item) => ({
          id: item.id,
          size: item.size,
          sugar: item.sugar,
          ice: item.ice,
          qty: item.qty,
        })),
        createdAt: placedAt.toISOString(),
        mode: 'demo',
        fulfilment,
      };
      if (!(await store.create(id, { fingerprint, order })))
        return replay(await store.get(id), fingerprint);
      return { created: true, order: view({ order, cancelledAt: null }) };
    },

    async find(id) {
      const record = await store.get(id);
      return record && view(record);
    },

    async cancel(id) {
      const record = await store.get(id);
      if (!record) return null;
      if (record.cancelledAt) return view(record);
      if (!view(record).cancellable) throw new CancellationError();
      await store.cancel(id, now().toISOString());
      return view(await store.get(id));
    },
  };
}
