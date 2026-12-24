import { normalizePromo, PROMOTIONS } from '/domain/promotions.mjs';
import { itemKey, mergeOrderItems } from '/domain/shop-logic.mjs';
import { initBrewBar } from './brew-bar.js';
import { $, $$, icon, toast } from './dom.js';
import { flyToCart, withTransition } from './effects.js';
import './shop-checkout.js';
import { closeCart, openCart, openDetail } from './shop-dialogs.js';
import {
  renderCart,
  renderCheckout,
  renderHistory,
  renderOffers,
  renderProducts,
  renderSuccess,
} from './shop-render.js';
import { persistCart, persistSaved, productOf, restore, state } from './shop-state.js';
import { trackOrder } from './shop-tracking.js';
import { specimen } from './specimen.js';
import { startSteam } from './steam.js';

const STATIC_ICONS = {
  '#open-search': 'search',
  '#cart-icon': 'bag',
  '#mobile-menu': 'menu',
  '#close-cart': 'close',
  '#close-detail': 'close',
  '#close-search': 'close',
  '#search-icon': 'search',
  '#menu-search-icon': 'search',
  '#payment-icon': 'payment',
};

const VIEWS = {
  home: { title: 'Một chút Mộc mỗi ngày' },
  menu: { title: 'Thực đơn' },
  story: { title: 'Chuyện của Mộc' },
  contact: { title: 'Liên hệ' },
  offers: { title: 'Ưu đãi', enter: () => renderOffers() },
  orders: { title: 'Đơn hàng của bạn', enter: () => renderHistory() },
  track: { title: 'Theo dõi đơn', enter: (parameter) => trackOrder(parameter) },
  checkout: { title: 'Đặt đơn mô phỏng', enter: () => renderCheckout() },
  success: { title: 'Đã nhận đơn mô phỏng', enter: () => renderSuccess() },
};

function decode(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return '';
  }
}

function route() {
  const [name, parameter = ''] = location.hash.slice(1).split('/');
  const target = Object.hasOwn(VIEWS, name) ? name : 'home';
  for (const view of $$('.page-view')) view.hidden = view.id !== `${target}-view`;
  for (const link of $$('#main-nav a')) link.classList.toggle('active', link.hash === `#${target}`);
  $('#main-nav').classList.remove('open');
  $('#mobile-menu').setAttribute('aria-expanded', 'false');
  closeCart();
  document.title = `${VIEWS[target].title} · Mộc Coffee House`;
  if (target !== 'track') trackOrder(null);
  VIEWS[target].enter?.(decode(parameter));
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function commitCart() {
  if (!persistCart()) toast('Trình duyệt chưa lưu được dữ liệu; giỏ vẫn dùng trong phiên này.');
  renderCart();
  renderCheckout();
}

function addItem(item) {
  try {
    state.cart = mergeOrderItems(state.cart, [item], state.products);
  } catch (error) {
    toast(error.message);
    return false;
  }
  commitCart();
  toast(`Đã thêm ${item.qty} ${productOf(item.id).name} vào giỏ.`);
  return true;
}

function toggleSaved(id) {
  const added = !state.saved.delete(id);
  if (added) state.saved.add(id);
  persistSaved();
  renderProducts();
  toast(added ? 'Đã lưu món vào danh sách yêu thích.' : 'Đã bỏ món khỏi danh sách đã lưu.');
}

function changeQuantity(key, delta) {
  const item = state.cart.find((candidate) => itemKey(candidate) === key);
  if (!item) return;
  const next = item.qty + delta;
  if (next < 1 || next > 10) return void toast('Chọn từ 1 đến 10 ly cho mỗi tùy chọn món.');
  item.qty = next;
  commitCart();
}

function applyTypedPromo() {
  try {
    state.promo = normalizePromo($('#promo-code').value);
    commitCart();
  } catch {
    const codes = PROMOTIONS.map((promotion) => promotion.code).join(', ');
    $('#promo-message').textContent = `Mã chưa hợp lệ. Các mã đang có: ${codes}.`;
  }
}

function reorder(index) {
  try {
    state.cart = mergeOrderItems(state.cart, state.history[index].items, state.products);
    commitCart();
    openCart();
    toast('Đã thêm các món; giá áp dụng theo thực đơn hiện tại.');
  } catch (error) {
    toast(error.message);
  }
}

/** Mỗi dòng gồm bộ chọn và việc cần làm; dòng khớp đầu tiên được thực hiện. */
const CLICK_ACTIONS = [
  ['[data-detail]', (node) => openDetail(node.dataset.detail, addItem, node)],
  [
    '[data-add]',
    (node) => {
      const item = { id: node.dataset.add, size: 'M', sugar: '50', ice: '100', note: '', qty: 1 };
      if (!addItem(item)) return;
      flyToCart(node.closest('.product-card').querySelector('img'), productOf(item.id).thumb);
    },
  ],
  ['[data-save]', (node) => toggleSaved(node.dataset.save)],
  ['[data-delta]', (node) => changeQuantity(node.dataset.key, Number(node.dataset.delta))],
  [
    '[data-remove]',
    (node) => {
      state.cart = state.cart.filter((item) => itemKey(item) !== node.dataset.remove);
      commitCart();
    },
  ],
  ['#apply-promo', applyTypedPromo],
  [
    '[data-use-promo]',
    (node) => {
      state.promo = node.dataset.usePromo;
      commitCart();
      toast(`Đã chọn mã ${state.promo} cho giỏ của bạn.`);
      openCart();
    },
  ],
  ['[data-reorder]', (node) => reorder(Number(node.dataset.reorder))],
  ['#go-checkout', () => (location.hash = 'checkout')],
  ['[data-browse]', closeCart],
  ['#open-cart,#footer-cart', openCart],
  ['#close-cart,#cart-overlay', closeCart],
];
document.addEventListener('click', (event) => {
  for (const [selector, action] of CLICK_ACTIONS) {
    const node = event.target.closest(selector);
    if (node) return action(node);
  }
});

$('#mobile-menu').addEventListener('click', () => {
  const open = $('#main-nav').classList.toggle('open');
  $('#mobile-menu').setAttribute('aria-expanded', String(open));
});
for (const button of $$('[data-category]'))
  button.addEventListener('click', () => {
    state.category = button.dataset.category;
    renderProducts();
  });
$('#menu-search').addEventListener('input', (event) => {
  state.query = event.target.value;
  renderProducts();
});
$('#product-sort').addEventListener('change', (event) => {
  state.sort = event.target.value;
  renderProducts();
});
$('#reset-filter').addEventListener('click', () => {
  Object.assign(state, { category: 'all', query: '' });
  $('#menu-search').value = '';
  renderProducts();
});
window.addEventListener('hashchange', () => withTransition(route));

async function initialize() {
  for (const [selector, name] of Object.entries(STATIC_ICONS)) $(selector).innerHTML = icon(name);
  try {
    const response = await fetch('/api/products');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    restore((await response.json()).products);
    renderProducts();
    renderCart();
    renderCheckout();
    initBrewBar({ products: state.products, onAdd: addItem });
  } catch (error) {
    console.warn('[Mộc] Không tải được thực đơn', error.message);
    const message =
      '<p class="search-empty">Chưa tải được thực đơn. Kiểm tra kết nối rồi tải lại trang.</p>';
    $('#featured-products').innerHTML = message;
    $('#menu-products').innerHTML = message;
  }
  $('#room-bug').innerHTML = specimen('phi-giao-hang/1');
  startSteam($('#steam'));
  route();
}
initialize();
