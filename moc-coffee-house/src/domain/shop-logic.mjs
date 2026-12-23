import { BusinessRuleError } from './errors.mjs';
import { bestPromotion, evaluatePromotion, normalizePromo } from './promotions.mjs';
import { RULES } from './rules.mjs';

const reject = (message) => {
  throw new BusinessRuleError(message);
};

export function normalizeCartItem(item, products) {
  if (!item || !products.some((product) => product.id === item.id))
    reject('Sản phẩm không hợp lệ.');
  if (!Number.isInteger(item.qty) || item.qty < RULES.minQty || item.qty > RULES.maxQty)
    reject('Số lượng phải là số nguyên từ 1 đến 10.');
  if (
    !RULES.sizes.includes(item.size) ||
    !RULES.levels.includes(String(item.sugar)) ||
    !RULES.levels.includes(String(item.ice))
  )
    reject('Tùy chọn thức uống không hợp lệ.');
  if (typeof item.note !== 'string' || item.note.length > RULES.itemNoteMax)
    reject('Ghi chú món tối đa 120 ký tự.');
  return {
    id: item.id,
    size: item.size,
    sugar: String(item.sugar),
    ice: String(item.ice),
    note: item.note.trim(),
    qty: item.qty,
  };
}

/** Hai dòng món được xem là cùng một tùy chọn khi khóa này trùng nhau. */
export function itemKey(item) {
  return encodeURIComponent(JSON.stringify([item.id, item.size, item.sugar, item.ice, item.note]));
}

export function unitPriceOf(product, size) {
  return product.price + (size === 'L' ? RULES.sizeLSurcharge : 0);
}

function assertQtyPerOption(lines) {
  const quantities = new Map();
  for (const line of lines) {
    const key = itemKey(line);
    const qty = (quantities.get(key) ?? 0) + line.qty;
    if (qty > RULES.maxQty) reject('Mỗi tùy chọn món chỉ nhận tối đa 10 ly.');
    quantities.set(key, qty);
  }
}

export function normalizeFulfilment(value = {}) {
  const method = value?.method || 'delivery';
  if (!['delivery', 'pickup'].includes(method)) reject('Hình thức nhận món không hợp lệ.');
  if (method === 'delivery') return { method };
  if (!RULES.stores.includes(value.storeId)) reject('Chọn điểm nhận món hợp lệ.');
  return { method, storeId: value.storeId };
}

/** Tính giá từng dòng, chưa xét ưu đãi và phí giao hàng. */
export function priceCart(items, products) {
  if (!Array.isArray(items) || items.length > RULES.maxLines) reject('Giỏ hàng không hợp lệ.');
  const lines = items.map((item) => {
    const normalized = normalizeCartItem(item, products);
    const product = products.find((candidate) => candidate.id === normalized.id);
    const unitPrice = unitPriceOf(product, normalized.size);
    return {
      ...normalized,
      name: product.name,
      category: product.category,
      unitPrice,
      lineTotal: unitPrice * normalized.qty,
    };
  });
  assertQtyPerOption(lines);
  return {
    lines,
    units: lines.reduce((sum, line) => sum + line.qty, 0),
    subtotal: lines.reduce((sum, line) => sum + line.lineTotal, 0),
  };
}

const baseShipping = (subtotal, method) =>
  method === 'pickup' || subtotal === 0 || subtotal >= RULES.freeShippingFrom
    ? 0
    : RULES.shippingFee;

function price(items, products, promo, fulfilment, now) {
  const { lines, units, subtotal } = priceCart(items, products);
  const code = normalizePromo(promo);
  const { method } = normalizeFulfilment(fulfilment);
  const fee = baseShipping(subtotal, method);
  const { reason, discount, freeShipping } = evaluatePromotion(code, {
    lines,
    subtotal,
    method,
    now,
  });
  const shipping = freeShipping ? 0 : fee;
  return {
    reason,
    saving: discount + fee - shipping,
    best: bestPromotion({ lines, subtotal, method, now, shippingFee: fee }),
    totals: {
      lines,
      units,
      subtotal,
      discount,
      shipping,
      total: subtotal - discount + shipping,
      promo: reason ? '' : code,
    },
  };
}

/** Tính tiền để tạo đơn. Mã không đủ điều kiện làm đơn bị từ chối. */
export function calculateCartTotals(
  items,
  products,
  promo = '',
  fulfilment = { method: 'delivery' },
  now = new Date(),
) {
  const { reason, totals } = price(items, products, promo, fulfilment, now);
  if (reason) reject(reason);
  return totals;
}

/**
 * Báo giá cho giao diện. Mã không đủ điều kiện được nêu lý do trong `promoIssue` thay vì
 * làm hỏng cả giỏ; `suggestion` là mã có lợi hơn mã đang dùng, nếu có.
 */
export function quoteCart(items, products, promo, fulfilment, now = new Date()) {
  const { reason, saving, best, totals } = price(items, products, promo, fulfilment, now);
  return {
    ...totals,
    promoIssue: reason,
    suggestion: best && best.saving > saving ? best : null,
  };
}

/** Chỉ nhận chuỗi. Đối tượng hay mảng không được ép thành văn bản như "[object Object]". */
const text = (value) => (typeof value === 'string' ? value.trim() : '');

export function validateCustomer(customer, fulfilment = { method: 'delivery' }) {
  const value = {
    name: text(customer?.name),
    phone: text(customer?.phone),
    address: text(customer?.address),
    note: text(customer?.note),
  };
  const errors = {};
  if (value.name.length < RULES.nameMin || value.name.length > RULES.nameMax)
    errors.name = 'Nhập họ tên từ 2 đến 80 ký tự.';
  if (!RULES.phonePattern.test(value.phone)) errors.phone = 'Nhập 10 chữ số, bắt đầu bằng 0.';
  const needsAddress = normalizeFulfilment(fulfilment).method === 'delivery';
  if (
    (needsAddress && value.address.length < RULES.addressMin) ||
    value.address.length > RULES.addressMax
  )
    errors.address = 'Nhập địa chỉ từ 10 đến 250 ký tự.';
  if (value.note.length > RULES.orderNoteMax) errors.note = 'Ghi chú đơn tối đa 200 ký tự.';
  return { value, errors, valid: Object.keys(errors).length === 0 };
}

export function mergeOrderItems(cart, items, products) {
  if (!Array.isArray(items) || !items.length) reject('Đơn chưa có món để đặt lại.');
  const merged = cart.map((item) => normalizeCartItem(item, products));
  for (const raw of items) {
    const item = normalizeCartItem(raw, products);
    const existing = merged.find((candidate) => itemKey(candidate) === itemKey(item));
    if (!existing) {
      merged.push(item);
      continue;
    }
    if (existing.qty + item.qty > RULES.maxQty) reject('Mỗi tùy chọn món chỉ nhận tối đa 10 ly.');
    existing.qty += item.qty;
  }
  if (merged.length > RULES.maxLines) reject('Giỏ hàng vượt giới hạn 50 dòng món.');
  return merged;
}

/** Khôi phục giỏ từ bộ nhớ trình duyệt, bỏ qua những dòng hỏng hoặc vượt giới hạn. */
export function restoreCart(raw, products) {
  if (!Array.isArray(raw)) return [];
  return raw.reduce((cart, item) => {
    try {
      return mergeOrderItems(cart, [item], products);
    } catch {
      return cart;
    }
  }, []);
}
