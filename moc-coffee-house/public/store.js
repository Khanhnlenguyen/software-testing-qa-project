import {
  calculateCartTotals,
  restoreCart,
  itemKey,
  validateCustomer,
  normalizeFulfilment,
  mergeOrderItems,
  unitPriceOf,
} from '/domain/shop-logic.mjs';
import { selectProducts } from '/domain/product-search.mjs';
import { RULES } from '/domain/rules.mjs';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const money = (value) => new Intl.NumberFormat('vi-VN').format(value);
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );
const icons = {
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  bag: '<path d="M5 7h14l1 14H4L5 7Z"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  heart:
    '<path d="M20.4 5.6a5.4 5.4 0 0 0-7.6 0L12 6.4l-.8-.8a5.4 5.4 0 0 0-7.6 7.6L12 21l8.4-7.8a5.4 5.4 0 0 0 0-7.6Z"/>',
  payment: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M7 15h4"/>',
};
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;
for (const [selector, name] of [
  ['#open-search', 'search'],
  ['#cart-icon', 'bag'],
  ['#mobile-menu', 'menu'],
  ['#close-cart', 'close'],
  ['#close-detail', 'close'],
  ['#close-search', 'close'],
  ['#search-icon', 'search'],
  ['#menu-search-icon', 'search'],
  ['#payment-icon', 'payment'],
])
  $(selector).innerHTML = icon(name);

const state = {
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
function loadStored(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function saveStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    toast('Trình duyệt chưa lưu được dữ liệu; giỏ vẫn dùng trong phiên này.');
  }
}
function toast(message) {
  const node = $('#toast');
  node.textContent = message;
  node.hidden = false;
  clearTimeout(window.mocToast);
  window.mocToast = setTimeout(() => (node.hidden = true), 3000);
}
const product = (id) => state.products.find((p) => p.id === id);
function currentTotals() {
  return calculateCartTotals(state.cart, state.products, state.promo, state.fulfilment);
}
function persist() {
  saveStored('moc-cart-v1', state.cart);
  saveStored('moc-promo-v1', state.promo);
  saveStored('moc-fulfilment-v1', state.fulfilment);
  renderCart();
  renderCheckoutSummary();
}
function productCard(p) {
  const saved = state.saved.has(p.id);
  return `<article class="product-card" data-product="${p.id}"><div class="product-photo"><button data-detail="${p.id}" aria-label="Xem chi tiết ${esc(p.name)}"><img src="${p.image}" class="${p.imageClass || ''}" alt="${esc(p.name)}" loading="lazy" width="400" height="500"></button><span class="product-tag">${esc(p.tag)}</span><button class="save-product ${saved ? 'saved' : ''}" data-save="${p.id}" aria-label="${saved ? 'Bỏ lưu' : 'Lưu'} ${esc(p.name)}" aria-pressed="${saved}">${icon('heart')}</button></div><div class="product-info"><span class="product-type">${esc(p.categoryName)}</span><button class="product-name-button" data-detail="${p.id}"><h3>${esc(p.name)}</h3></button><p>${esc(p.short)}</p><div class="product-bottom"><span class="product-price">${money(p.price)} <small>đ</small></span><button class="quick-add" data-add="${p.id}" aria-label="Thêm ${esc(p.name)} size M vào giỏ">+</button></div></div></article>`;
}
function renderProducts() {
  $('#featured-products').innerHTML = state.products
    .filter((p) => p.featured)
    .map(productCard)
    .join('');
  const items = selectProducts(state.products, state);
  $('#menu-products').innerHTML = items.map(productCard).join('');
  $('#product-count').textContent = `${items.length} thức uống`;
  $('#menu-empty').hidden = items.length > 0;
  $$('[data-category]').forEach((button) =>
    button.classList.toggle('active', button.dataset.category === state.category),
  );
}
function addItem(item) {
  try {
    state.cart = mergeOrderItems(state.cart, [item], state.products);
  } catch (error) {
    toast(error.message);
    return false;
  }
  persist();
  toast(`Đã thêm ${item.qty} ${product(item.id).name} vào giỏ.`);
  return true;
}
function openCart() {
  renderCart();
  $('#cart-overlay').hidden = false;
  $('#cart-drawer').hidden = false;
  document.body.classList.add('locked');
  $('#close-cart').focus();
}
function closeCart() {
  if ($('#cart-drawer').hidden) return;
  $('#cart-overlay').hidden = true;
  $('#cart-drawer').hidden = true;
  document.body.classList.remove('locked');
  $('#open-cart').focus();
}
function summaryLines(totals) {
  return `<div class="summary-line"><span>Tạm tính</span><span>${money(totals.subtotal)} đ</span></div>${totals.discount ? `<div class="summary-line discount"><span>Ưu đãi MOC10</span><span>−${money(totals.discount)} đ</span></div>` : ''}<div class="summary-line"><span>${state.fulfilment.method === 'pickup' ? 'Nhận tại quầy' : 'Phí giao hàng mô phỏng'}</span><span>${totals.shipping ? money(totals.shipping) + ' đ' : 'Miễn phí'}</span></div><div class="summary-line grand-total"><span>Tổng cộng</span><strong>${money(totals.total)} đ</strong></div>`;
}
function itemRow(item, editable = true) {
  const p = product(item.id);
  const key = itemKey(item);
  const price = unitPriceOf(p, item.size) * item.qty;
  return `<div class="cart-item"><img class="cart-item-image ${p.imageClass || ''}" src="${p.image}" alt="${esc(p.name)}"><div><div class="cart-item-head"><h3>${esc(p.name)}</h3>${editable ? `<button class="remove-item" data-remove="${esc(key)}" aria-label="Bỏ món ${esc(p.name)}">Bỏ món</button>` : ''}</div><p class="cart-options">Size ${item.size} · ${item.sugar}% ngọt · ${item.ice}% đá${item.note ? ' · ' + esc(item.note) : ''}</p><div class="cart-item-bottom">${editable ? `<div class="quantity-control"><button data-delta="-1" data-key="${esc(key)}" aria-label="Giảm ${esc(p.name)}">−</button><output>${item.qty}</output><button data-delta="1" data-key="${esc(key)}" aria-label="Tăng ${esc(p.name)}">+</button></div>` : `<span>${item.qty} ly</span>`}<span class="checkout-item-price">${money(price)} đ</span></div></div></div>`;
}
function renderCart() {
  const totals = currentTotals();
  $('#cart-count').textContent = totals.units;
  $('#drawer-count').textContent = totals.units;
  $('#open-cart').setAttribute('aria-label', `Giỏ hàng ${totals.units} ly, mở giỏ`);
  if (!state.cart.length) {
    $('#cart-items').innerHTML =
      `<div class="cart-empty">${icon('bag')}<h3>Giỏ hàng đang chờ một chút Mộc.</h3><p>Chọn một thức uống yêu thích để bắt đầu nhé.</p><a href="#menu" class="button button-dark" data-browse>Khám phá thực đơn <span>↗</span></a></div>`;
    $('#cart-bottom').hidden = true;
    return;
  }
  $('#cart-items').innerHTML =
    `<div class="free-shipping">${state.fulfilment.method === 'pickup' ? 'Nhận tại quầy không tính phí giao hàng.' : totals.subtotal < RULES.freeShippingFrom ? 'Thêm ' + money(RULES.freeShippingFrom - totals.subtotal) + ' đ tiền hàng để miễn phí giao hàng.' : 'Đơn của bạn được miễn phí giao hàng mô phỏng.'}<div class="free-track"><span style="width:${Math.min((totals.subtotal / RULES.freeShippingFrom) * 100, 100)}%"></span></div></div>` +
    state.cart.map((item) => itemRow(item)).join('');
  $('#cart-bottom').hidden = false;
  $('#cart-bottom').innerHTML =
    `<div class="promo-row"><input id="promo-code" aria-label="Mã ưu đãi" placeholder="Mã ưu đãi · thử MOC10" value="${esc(state.promo)}" maxlength="20"><button id="apply-promo">Áp dụng</button></div><p id="promo-message" class="promo-message">${state.promo ? 'Đã áp dụng giảm 10%, tối đa 30.000 đồng.' : ''}</p>${summaryLines(totals)}<button class="button button-dark wide" id="go-checkout">Tiến hành đặt món <span>→</span></button><p class="cart-safe-note">Đơn thử nghiệm · Không thu tiền thực</p>`;
}
function renderCheckoutSummary() {
  if (!state.products.length) return;
  const totals = currentTotals();
  $('#checkout-summary').innerHTML =
    `<h2>Đơn hàng của bạn</h2>${state.cart.length ? state.cart.map((x) => itemRow(x, false)).join('') + summaryLines(totals) : '<p class="checkout-empty">Giỏ hàng đang trống. Hãy chọn món trước khi đặt hàng.</p><a href="#menu" class="button button-outline wide">Xem thực đơn →</a>'}`;
  $('#place-order').disabled = state.busy || !state.cart.length;
}
let detailId = null,
  detailQty = 1;
function openDetail(id) {
  const p = product(id);
  if (!p) return;
  detailId = id;
  detailQty = 1;
  closeCart();
  $('#search-dialog').close();
  const options = (name, title, values, selected) =>
    `<fieldset class="option-group"><legend>${title}</legend><div>${values.map(([value, label]) => `<label><input type="radio" name="${name}" value="${value}" ${value === selected ? 'checked' : ''}><span>${label}</span></label>`).join('')}</div></fieldset>`;
  $('#product-detail').innerHTML =
    `<div class="detail-grid"><div class="detail-image"><img src="${p.image}" alt="${esc(p.name)}" class="${p.imageClass || ''}"></div><form class="detail-body" id="detail-form"><span class="eyebrow">${esc(p.categoryName)} · ${esc(p.tag)}</span><h2>${esc(p.name)}</h2><strong id="detail-unit-price" class="detail-price">${money(p.price)} đ</strong><p class="detail-description">${esc(p.description)}</p><div class="flavor-notes">${p.notes.map((x) => `<span>${esc(x)}</span>`).join('')}</div>${options(
      'size',
      'Chọn kích cỡ',
      [
        ['M', 'M · Tiêu chuẩn'],
        ['L', 'L · +10.000 đ'],
      ],
      'M',
    )}${options(
      'sugar',
      'Độ ngọt',
      [
        ['0', 'Không đường'],
        ['50', '50% ngọt'],
        ['100', '100% ngọt'],
      ],
      '50',
    )}${options(
      'ice',
      'Lượng đá',
      [
        ['0', 'Không đá'],
        ['50', 'Ít đá'],
        ['100', 'Đá tiêu chuẩn'],
      ],
      '100',
    )}<textarea name="note" class="detail-note" maxlength="120" rows="2" aria-label="Ghi chú riêng cho món" placeholder="Ghi chú riêng cho món (nếu có)..."></textarea><div class="detail-actions"><div class="quantity-control"><button type="button" id="detail-minus" aria-label="Giảm số lượng">−</button><output id="detail-qty">1</output><button type="button" id="detail-plus" aria-label="Tăng số lượng">+</button></div><button class="button button-dark" type="submit">Thêm vào giỏ <span id="detail-add-price">${money(p.price)} đ</span></button></div></form></div>`;
  const form = $('#detail-form');
  const updatePrice = () => {
    const size = new FormData(form).get('size');
    const unit = unitPriceOf(p, size);
    $('#detail-unit-price').textContent = money(unit) + ' đ';
    $('#detail-add-price').textContent = money(unit * detailQty) + ' đ';
    $('#detail-qty').textContent = detailQty;
  };
  form.addEventListener('change', updatePrice);
  $('#detail-minus').addEventListener('click', () => {
    detailQty = Math.max(1, detailQty - 1);
    updatePrice();
  });
  $('#detail-plus').addEventListener('click', () => {
    detailQty = Math.min(10, detailQty + 1);
    updatePrice();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    if (addItem({ id: detailId, ...values, qty: detailQty })) {
      $('#product-dialog').close();
      openCart();
    }
  });
  if (!$('#product-dialog').open) $('#product-dialog').showModal();
}
function renderSearch() {
  const found = selectProducts(state.products, { query: $('#global-search').value });
  $('#search-results').innerHTML = found.length
    ? found
        .map(
          (p) =>
            `<button class="search-result" data-detail="${p.id}"><img src="${p.image}" class="${p.imageClass || ''}" alt="${esc(p.name)}"><span><strong>${esc(p.name)}</strong><small>${money(p.price)} đ · ${esc(p.categoryName)}</small></span><span>↗</span></button>`,
        )
        .join('')
    : '<p class="search-empty">Chưa có thức uống phù hợp. Thử từ khóa khác nhé.</p>';
}
function route() {
  const name = location.hash.slice(1).split('?')[0] || 'home';
  const target = [
    'home',
    'menu',
    'story',
    'contact',
    'checkout',
    'success',
    'offers',
    'orders',
  ].includes(name)
    ? name
    : 'home';
  $$('.page-view').forEach((view) => (view.hidden = view.id !== target + '-view'));
  $$('#main-nav a').forEach((a) => a.classList.toggle('active', a.hash === '#' + target));
  $('#main-nav').classList.remove('open');
  $('#mobile-menu').setAttribute('aria-expanded', 'false');
  closeCart();
  document.title =
    {
      offers: 'Ưu đãi',
      orders: 'Đơn hàng của bạn',
      home: 'Một chút Mộc mỗi ngày',
      menu: 'Thực đơn',
      story: 'Chuyện của Mộc',
      contact: 'Liên hệ',
      checkout: 'Đặt đơn mô phỏng',
      success: 'Đã nhận đơn thử nghiệm',
    }[target] + ' · Mộc Coffee House';
  if (target === 'checkout') {
    syncFulfilment();
    renderCheckoutSummary();
  }
  if (target === 'orders') renderHistory();
  if (target === 'success') {
    const order = state.lastOrder || loadStored('moc-last-order', null);
    $('#success-order').innerHTML = order
      ? `<p><span>Mã đơn thử nghiệm</span><strong>${esc(order.id)}</strong></p><p><span>Số lượng</span><strong>${order.units} ly</strong></p><p><span>Thanh toán</span><strong>Mô phỏng khi nhận hàng</strong></p><p><span>Tổng cộng</span><strong>${money(order.total)} đ</strong></p>`
      : '<p>Chưa có đơn thử nghiệm trong phiên này.</p>';
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}
document.addEventListener('click', (event) => {
  const detail = event.target.closest('[data-detail]');
  if (detail) {
    openDetail(detail.dataset.detail);
    return;
  }
  const add = event.target.closest('[data-add]');
  if (add) {
    addItem({ id: add.dataset.add, size: 'M', sugar: '50', ice: '100', note: '', qty: 1 });
    return;
  }
  const save = event.target.closest('[data-save]');
  if (save) {
    const id = save.dataset.save;
    state.saved.has(id) ? state.saved.delete(id) : state.saved.add(id);
    saveStored('moc-saved-v1', [...state.saved]);
    renderProducts();
    toast(
      state.saved.has(id)
        ? 'Đã lưu món vào danh sách yêu thích.'
        : 'Đã bỏ món khỏi danh sách đã lưu.',
    );
    return;
  }
  const delta = event.target.closest('[data-delta]');
  if (delta) {
    const item = state.cart.find((x) => itemKey(x) === delta.dataset.key);
    if (item) {
      const next = item.qty + Number(delta.dataset.delta);
      if (next >= 1 && next <= 10) {
        item.qty = next;
        persist();
      } else toast('Chọn từ 1 đến 10 ly cho mỗi tùy chọn món.');
    }
    return;
  }
  const remove = event.target.closest('[data-remove]');
  if (remove) {
    state.cart = state.cart.filter((x) => itemKey(x) !== remove.dataset.remove);
    persist();
    return;
  }
  if (event.target.closest('#apply-promo')) {
    const value = $('#promo-code').value.trim().toUpperCase();
    if (value && value !== 'MOC10') {
      $('#promo-message').textContent = 'Mã chưa hợp lệ. Bạn có thể thử MOC10.';
      return;
    }
    state.promo = value;
    persist();
    return;
  }
  if (event.target.closest('#go-checkout')) {
    if (state.cart.length) location.hash = 'checkout';
    return;
  }
  if (event.target.closest('[data-browse]')) closeCart();
});
$('#open-cart').addEventListener('click', openCart);
$('#footer-cart').addEventListener('click', openCart);
$('#close-cart').addEventListener('click', closeCart);
$('#cart-overlay').addEventListener('click', closeCart);
$('#close-detail').addEventListener('click', () => $('#product-dialog').close());
$('#open-search').addEventListener('click', () => {
  renderSearch();
  $('#search-dialog').showModal();
  $('#global-search').focus();
});
$('#close-search').addEventListener('click', () => $('#search-dialog').close());
$('#global-search').addEventListener('input', renderSearch);
$('#mobile-menu').addEventListener('click', () => {
  const open = $('#main-nav').classList.toggle('open');
  $('#mobile-menu').setAttribute('aria-expanded', String(open));
});
$$('[data-category]').forEach((button) =>
  button.addEventListener('click', () => {
    state.category = button.dataset.category;
    renderProducts();
  }),
);
$('#menu-search').addEventListener('input', (event) => {
  state.query = event.target.value;
  renderProducts();
});
$('#product-sort').addEventListener('change', (event) => {
  state.sort = event.target.value;
  renderProducts();
});
$('#reset-filter').addEventListener('click', () => {
  state.category = 'all';
  state.query = '';
  $('#menu-search').value = '';
  renderProducts();
});
for (const dialog of $$('.product-dialog,.search-dialog'))
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom
      )
        dialog.close();
    }
  });
document.addEventListener('keydown', (event) => {
  if ($('#cart-drawer').hidden) return;
  if (event.key === 'Escape') {
    closeCart();
    return;
  }
  if (event.key === 'Tab') {
    const nodes = [
      ...$('#cart-drawer').querySelectorAll('button:not(:disabled),input,a[href]'),
    ].filter((x) => x.getClientRects().length);
    const first = nodes[0],
      last = nodes.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }
});
$('#checkout-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (state.busy || !state.cart.length) return;
  const customer = validateCustomer(
    Object.fromEntries(new FormData(event.currentTarget)),
    state.fulfilment,
  );
  $$('[data-error]').forEach(
    (node) => (node.textContent = customer.errors[node.dataset.error] || ''),
  );
  $$('#checkout-form input').forEach((input) =>
    input.classList.toggle('invalid', !!customer.errors[input.name]),
  );
  $('#checkout-error').textContent = '';
  if (!customer.valid) {
    $(`[name="${Object.keys(customer.errors)[0]}"]`)?.focus();
    return;
  }
  const payload = {
    customer: customer.value,
    items: state.cart,
    promo: state.promo,
    fulfilment: state.fulfilment,
  };
  const fingerprint = JSON.stringify(payload);
  if (!state.pending || state.pending.fingerprint !== fingerprint)
    state.pending = { fingerprint, key: crypto.randomUUID() };
  state.busy = true;
  const button = $('#place-order');
  button.disabled = true;
  button.textContent = 'Đang ghi nhận đơn thử nghiệm...';
  try {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': state.pending.key },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || 'Đơn chưa được xác nhận. Bạn có thể thử lại.');
    state.history = [{ ...data, items: state.cart.map((x) => ({ ...x })) }, ...state.history].slice(
      0,
      20,
    );
    saveStored('moc-orders-v1', state.history);
    state.lastOrder = data;
    saveStored('moc-last-order', {
      id: data.id,
      total: data.total,
      units: data.units,
      createdAt: data.createdAt,
    });
    state.cart = [];
    state.promo = '';
    state.pending = null;
    persist();
    console.info('[Mộc] Đơn thử nghiệm được xác nhận', { id: data.id, total: data.total });
    location.hash = 'success';
  } catch (error) {
    $('#checkout-error').textContent =
      error.message === 'Failed to fetch'
        ? 'Chưa nhận được xác nhận. Kiểm tra kết nối rồi gửi lại cùng thông tin.'
        : error.message;
  } finally {
    state.busy = false;
    button.disabled = !state.cart.length;
    button.innerHTML = 'Xác nhận đơn mô phỏng <span>→</span>';
  }
});
$('#checkout-form').addEventListener('input', (event) => {
  const input = event.target;
  if (!['name', 'phone', 'address', 'note'].includes(input.name)) return;
  input.classList.remove('invalid');
  const message = $(`[data-error="${input.name}"]`);
  if (message) message.textContent = '';
  $('#checkout-error').textContent = '';
});
window.addEventListener('hashchange', route);
async function initialize() {
  try {
    const response = await fetch('/api/products');
    if (!response.ok) throw new Error('Không tải được thực đơn');
    const data = await response.json();
    state.products = data.products;
    const saved = loadStored('moc-saved-v1', []);
    state.saved = new Set(Array.isArray(saved) ? saved.filter((id) => product(id)) : []);
    state.cart = restoreCart(loadStored('moc-cart-v1', []), state.products);
    try {
      state.fulfilment = normalizeFulfilment(loadStored('moc-fulfilment-v1', {}));
    } catch {
      state.fulfilment = { method: 'delivery' };
    }
    state.history = loadStored('moc-orders-v1', []);
    if (!Array.isArray(state.history)) state.history = [];
    state.history = state.history
      .filter((x) => x && typeof x.id === 'string' && Array.isArray(x.items))
      .slice(0, 20);
    syncFulfilment();
    state.promo = loadStored('moc-promo-v1', '') === 'MOC10' ? 'MOC10' : '';
    renderProducts();
    renderCart();
    renderCheckoutSummary();
    route();
    console.info('[Mộc] Website sẵn sàng', { products: state.products.length });
  } catch {
    $('#featured-products').innerHTML =
      '<p class="search-empty">Chưa tải được thực đơn. Kiểm tra máy chủ cục bộ rồi tải lại trang.</p>';
    $('#menu-products').innerHTML = $('#featured-products').innerHTML;
    route();
  }
}
initialize();

function syncFulfilment() {
  const pickup = state.fulfilment.method === 'pickup';
  $('#pickup-location').hidden = !pickup;
  $('#delivery-address-label').hidden = pickup;
  $('#customer-address').required = !pickup;
  $$('[name="fulfilment-method"]').forEach(
    (x) => (x.checked = x.value === state.fulfilment.method),
  );
  $('#pickup-store').value = state.fulfilment.storeId || 'studio';
}
function renderHistory() {
  const node = $('#order-history');
  if (!state.history.length) {
    node.innerHTML =
      '<div class="empty-state"><span>☕</span><h3>Một chút Mộc đang chờ bạn.</h3><p>Chưa có đơn mô phỏng nào được lưu trên trình duyệt này.</p><a class="button button-dark" href="#menu">Khám phá thực đơn ↗</a></div>';
    return;
  }
  node.innerHTML = state.history
    .map(
      (order, index) =>
        `<article class="history-card"><header><div><span class="eyebrow">${esc(order.id)}</span><h2>${new Date(order.createdAt).toLocaleString('vi-VN')}</h2></div><span class="order-badge">Đã ghi nhận · mô phỏng</span></header><div class="history-items">${order.items
          .map((item) => {
            const p = product(item.id);
            return p
              ? `<div><img src="${p.image}" alt="${esc(p.name)}"><p><strong>${esc(p.name)}</strong><span>${esc(item.qty)} ly · size ${esc(item.size)} · ${esc(item.sugar)}% ngọt · ${esc(item.ice)}% đá</span></p></div>`
              : '';
          })
          .join(
            '',
          )}</div><footer><div><p>${order.fulfilment?.method === 'pickup' ? 'Nhận tại ' + (order.fulfilment.storeId === 'garden' ? 'Mộc Garden' : 'Mộc Studio') : 'Giao hàng mô phỏng'}</p><strong>${money(Number(order.total) || 0)}đ</strong></div><button class="button button-outline" data-reorder="${index}">Đặt lại các món ↗</button></footer></article>`,
    )
    .join('');
}
$$('[name="fulfilment-method"]').forEach((input) =>
  input.addEventListener('change', () => {
    state.fulfilment = normalizeFulfilment(
      input.value === 'pickup'
        ? { method: 'pickup', storeId: $('#pickup-store').value }
        : { method: 'delivery' },
    );
    state.pending = null;
    syncFulfilment();
    persist();
  }),
);
$('#pickup-store').addEventListener('change', () => {
  state.fulfilment = normalizeFulfilment({ method: 'pickup', storeId: $('#pickup-store').value });
  state.pending = null;
  persist();
});
document.addEventListener('click', (event) => {
  if (event.target.closest('[data-use-promo]')) {
    state.promo = 'MOC10';
    persist();
    toast('Đã lưu MOC10 cho giỏ của bạn.');
    openCart();
  }
  const button = event.target.closest('[data-reorder]');
  if (button) {
    try {
      const order = state.history[Number(button.dataset.reorder)];
      if (!order) throw new Error('Không tìm thấy đơn.');
      state.cart = mergeOrderItems(state.cart, order.items, state.products);
      persist();
      openCart();
      toast('Đã thêm các món; giá áp dụng theo thực đơn hiện tại.');
    } catch (error) {
      toast(error.message);
    }
  }
});
