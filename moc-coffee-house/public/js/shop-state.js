import { normalizePromo } from '/domain/promotions.mjs';
import { normalizeFulfilment, quoteCart, restoreCart } from '/domain/shop-logic.mjs';
import { load, save } from './storage.js';

const HISTORY_LIMIT = 20;

export const state = {
  products: [],
  cart: [],
  saved: new Set(),
  promo: '',
  category: 'all',
  query: '',
  sort: 'default',
  lastOrder: null,
  pending: null,
  busy: false,
  fulfilment: { method: 'delivery' },
  history: [],
};

export const productOf = (id) => state.products.find((product) => product.id === id);
export const quote = () =>
  quoteCart(state.cart, state.products, state.promo, state.fulfilment, new Date());

const attempt = (read, fallback) => {
  try {
    return read();
  } catch {
    return fallback;
  }
};

export function restore(products) {
  state.products = products;
  const saved = load('moc-saved-v1', []);
  state.saved = new Set(Array.isArray(saved) ? saved.filter(productOf) : []);
  state.cart = restoreCart(load('moc-cart-v1', []), products);
  state.fulfilment = attempt(() => normalizeFulfilment(load('moc-fulfilment-v1', {})), {
    method: 'delivery',
  });
  state.promo = attempt(() => normalizePromo(load('moc-promo-v1', '')), '');
  const history = load('moc-orders-v1', []);
  state.history = (Array.isArray(history) ? history : [])
    .filter((order) => order && typeof order.id === 'string' && Array.isArray(order.items))
    .slice(0, HISTORY_LIMIT);
  state.lastOrder = load('moc-last-order', null);
}

/** Trả về false nếu trình duyệt không lưu được giỏ. */
export function persistCart() {
  return [
    save('moc-cart-v1', state.cart),
    save('moc-promo-v1', state.promo),
    save('moc-fulfilment-v1', state.fulfilment),
  ].every(Boolean);
}

export const persistSaved = () => save('moc-saved-v1', [...state.saved]);

/** Ghi đơn vào lịch sử. `items` giữ nguyên ghi chú món vì máy chủ không lưu ghi chú. */
export function recordOrder(order, items) {
  state.history = [{ ...order, items }, ...state.history].slice(0, HISTORY_LIMIT);
  state.lastOrder = { id: order.id, total: order.total, units: order.units };
  save('moc-orders-v1', state.history);
  save('moc-last-order', state.lastOrder);
}

export function updateHistory(order) {
  const entry = state.history.find((candidate) => candidate.id === order.id);
  if (!entry) return;
  Object.assign(entry, { status: order.status, stages: order.stages });
  save('moc-orders-v1', state.history);
}
