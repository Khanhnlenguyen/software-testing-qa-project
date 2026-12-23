import {
  BusinessRuleError,
  calculateCartTotals,
  normalizeFulfilment,
  validateCustomer,
} from '../domain/shop-logic.mjs';

export class IdempotencyConflictError extends Error {
  constructor() {
    super('Khóa giao dịch đã được dùng cho nội dung khác.');
    this.name = 'IdempotencyConflictError';
  }
}

/**
 * Lưu đơn trong bộ nhớ. Kho khóa có giới hạn để tiến trình không phình bộ nhớ:
 * khi đầy, khóa cũ nhất bị bỏ trước.
 */
export function createOrderService({ products, maxKeys = 1000, now = () => new Date() }) {
  const orders = new Map();
  let sequence = 0;

  return {
    get size() {
      return orders.size;
    },
    place(key, body) {
      const fulfilment = normalizeFulfilment(body.fulfilment);
      const customer = validateCustomer(body.customer, fulfilment);
      if (!customer.valid)
        throw new BusinessRuleError(Object.values(customer.errors)[0], customer.errors);
      const totals = calculateCartTotals(body.items, products, body.promo ?? '', fulfilment);
      if (!totals.units) throw new BusinessRuleError('Giỏ hàng đang trống.');

      const fingerprint = JSON.stringify({
        customer: customer.value,
        items: totals.lines.map(({ id, size, sugar, ice, note, qty }) => ({
          id,
          size,
          sugar,
          ice,
          note,
          qty,
        })),
        promo: totals.promo,
        fulfilment,
      });
      const previous = orders.get(key);
      if (previous) {
        if (previous.fingerprint !== fingerprint) throw new IdempotencyConflictError();
        return { created: false, order: previous.order };
      }

      const order = {
        id: `MOC-${String(++sequence).padStart(5, '0')}`,
        units: totals.units,
        subtotal: totals.subtotal,
        discount: totals.discount,
        shipping: totals.shipping,
        total: totals.total,
        createdAt: now().toISOString(),
        mode: 'local-demo',
        fulfilment,
        status: 'received',
      };
      if (orders.size >= maxKeys) orders.delete(orders.keys().next().value);
      orders.set(key, { fingerprint, order });
      return { created: true, order };
    },
  };
}
