import { selectProducts } from '/domain/product-search.mjs';
import { ORDER_ID } from '/domain/order-id.mjs';
import { orderProgress, STATUS_LABELS } from '/domain/order-status.mjs';
import { isOpen, minutesToChange, PROMOTIONS } from '/domain/promotions.mjs';
import { RULES } from '/domain/rules.mjs';
import { itemKey, unitPriceOf } from '/domain/shop-logic.mjs';
import { $, $$, esc, icon, money } from './dom.js';
import { productOf, quote, state } from './shop-state.js';

const isPickup = () => state.fulfilment.method === 'pickup';

function productCard(product) {
  const saved = state.saved.has(product.id);
  const name = esc(product.name);
  return `<article class="product-card" data-product="${product.id}">
    <div class="product-photo">
      <button data-detail="${product.id}" aria-label="Xem chi tiết ${name}"><img src="${product.thumb}" alt="${name}" loading="lazy" width="400" height="500"></button>
      <span class="product-tag">${esc(product.tag)}</span>
      <button class="save-product ${saved ? 'saved' : ''}" data-save="${product.id}" aria-label="${saved ? 'Bỏ lưu' : 'Lưu'} ${name}" aria-pressed="${saved}">${icon('heart')}</button>
    </div>
    <div class="product-info">
      <span class="product-type">${esc(product.categoryName)}</span>
      <button class="product-name-button" data-detail="${product.id}"><h3>${name}</h3></button>
      <p>${esc(product.short)}</p>
      <div class="product-bottom">
        <span class="product-price">${money(product.price)} <small>đ</small></span>
        <button class="quick-add" data-add="${product.id}" aria-label="Thêm ${name} size M vào giỏ">+</button>
      </div>
    </div>
  </article>`;
}

export function renderProducts() {
  $('#featured-products').innerHTML = state.products
    .filter((product) => product.featured)
    .map(productCard)
    .join('');
  const found = selectProducts(state.products, state);
  $('#menu-products').innerHTML = found.map(productCard).join('');
  $('#product-count').textContent = `${found.length} thức uống`;
  $('#menu-empty').hidden = found.length > 0;
  for (const button of $$('[data-category]'))
    button.classList.toggle('active', button.dataset.category === state.category);
}

function itemRow(item, editable) {
  const product = productOf(item.id);
  const name = esc(product.name);
  const key = esc(itemKey(item));
  const price = unitPriceOf(product, item.size) * item.qty;
  const note = item.note ? ` · ${esc(item.note)}` : '';
  const quantity = editable
    ? `<div class="quantity-control"><button data-delta="-1" data-key="${key}" aria-label="Giảm ${name}">−</button><output>${item.qty}</output><button data-delta="1" data-key="${key}" aria-label="Tăng ${name}">+</button></div>`
    : `<span>${item.qty} ly</span>`;
  return `<div class="cart-item">
    <img class="cart-item-image" src="${product.thumb}" alt="${name}">
    <div>
      <div class="cart-item-head"><h3>${name}</h3>${editable ? `<button class="remove-item" data-remove="${key}" aria-label="Bỏ món ${name}">Bỏ món</button>` : ''}</div>
      <p class="cart-options">Size ${item.size} · ${item.sugar}% ngọt · ${item.ice}% đá${note}</p>
      <div class="cart-item-bottom">${quantity}<span class="checkout-item-price">${money(price)} đ</span></div>
    </div>
  </div>`;
}

function summaryLines(totals) {
  const discount = totals.discount
    ? `<div class="summary-line discount"><span>Ưu đãi ${totals.promo}</span><span>−${money(totals.discount)} đ</span></div>`
    : '';
  return `<div class="summary-line"><span>Tạm tính</span><span>${money(totals.subtotal)} đ</span></div>${discount}
    <div class="summary-line"><span>${isPickup() ? 'Nhận tại quầy' : 'Phí giao hàng mô phỏng'}</span><span>${totals.shipping ? `${money(totals.shipping)} đ` : 'Miễn phí'}</span></div>
    <div class="summary-line grand-total"><span>Tổng cộng</span><strong>${money(totals.total)} đ</strong></div>`;
}

function shippingHint({ subtotal, shipping }) {
  if (isPickup()) return 'Nhận tại quầy không tính phí giao hàng.';
  if (shipping === 0) return 'Đơn của bạn được miễn phí giao hàng mô phỏng.';
  return `Thêm ${money(RULES.freeShippingFrom - subtotal)} đ tiền hàng để miễn phí giao hàng.`;
}

function promoMessage(totals) {
  if (totals.promoIssue) return `${totals.promoIssue} Đơn đang tính theo giá thường.`;
  const applied = PROMOTIONS.find((promotion) => promotion.code === totals.promo);
  return applied ? `Đã áp dụng. ${applied.summary}` : '';
}

export function renderCart() {
  const totals = quote();
  $('#cart-count').textContent = totals.units;
  $('#drawer-count').textContent = totals.units;
  $('#open-cart').setAttribute('aria-label', `Giỏ hàng ${totals.units} ly, mở giỏ`);
  $('#cart-bottom').hidden = !state.cart.length;
  if (!state.cart.length) {
    $('#cart-items').innerHTML =
      `<div class="cart-empty">${icon('bag')}<h3>Giỏ hàng đang chờ một chút Mộc.</h3><p>Chọn một thức uống yêu thích để bắt đầu nhé.</p><a href="#menu" class="button button-dark" data-browse>Khám phá thực đơn <span>↗</span></a></div>`;
    return;
  }
  const progress = Math.min((totals.subtotal / RULES.freeShippingFrom) * 100, 100);
  $('#cart-items').innerHTML =
    `<div class="free-shipping">${shippingHint(totals)}<div class="free-track"><span style="width:${progress}%"></span></div></div>` +
    state.cart.map((item) => itemRow(item, true)).join('');
  const { suggestion } = totals;
  $('#cart-bottom').innerHTML =
    `<div class="promo-row"><input id="promo-code" aria-label="Mã ưu đãi" placeholder="Mã ưu đãi · thử MOC10" value="${esc(state.promo)}" maxlength="20"><button id="apply-promo">Áp dụng</button></div>
    <p id="promo-message" class="promo-message" role="status">${promoMessage(totals)}</p>
    ${suggestion ? `<p class="promo-suggestion"><span>Mã <strong>${suggestion.code}</strong> giúp đơn này tiết kiệm ${money(suggestion.saving)} đ.</span><button data-use-promo="${suggestion.code}">Dùng mã này</button></p>` : ''}
    ${summaryLines(totals)}
    <button class="button button-dark wide" id="go-checkout">Tiến hành đặt món <span>→</span></button>
    <p class="cart-safe-note">Đơn mô phỏng · Không thu tiền thực</p>`;
}

export function renderCheckout() {
  const pickup = isPickup();
  $('#pickup-location').hidden = !pickup;
  $('#delivery-address-label').hidden = pickup;
  $('#customer-address').required = !pickup;
  for (const input of $$('[name="fulfilment-method"]'))
    input.checked = input.value === state.fulfilment.method;
  $('#pickup-store').value = state.fulfilment.storeId || 'studio';

  const totals = quote();
  const issue = totals.promoIssue
    ? `<p class="promo-message">${esc(promoMessage(totals))}</p>`
    : '';
  $('#checkout-summary').innerHTML =
    '<h2>Đơn hàng của bạn</h2>' +
    (state.cart.length
      ? state.cart.map((item) => itemRow(item, false)).join('') + issue + summaryLines(totals)
      : '<p class="checkout-empty">Giỏ hàng đang trống. Hãy chọn món trước khi đặt hàng.</p><a href="#menu" class="button button-outline wide">Xem thực đơn →</a>');
  $('#place-order').disabled = state.busy || !state.cart.length;
}

const duration = (minutes) =>
  [Math.floor(minutes / 60) && `${Math.floor(minutes / 60)} giờ`, `${minutes % 60} phút`]
    .filter(Boolean)
    .join(' ');

function promotionStatus({ window }, now) {
  if (!window) return { open: true, text: 'Dùng được cả ngày' };
  const open = isOpen(window, now);
  const left = duration(minutesToChange(window, now));
  return { open, text: open ? `Đang diễn ra · còn ${left}` : `Mở lại sau ${left}` };
}

export function renderOffers(now = new Date()) {
  $('#promotion-cards').innerHTML = PROMOTIONS.map((promotion) => {
    const { open, text } = promotionStatus(promotion, now);
    return `<article class="voucher-card">
      <span class="voucher-status ${open ? 'open' : ''}">${text}</span>
      <h2>${esc(promotion.title)}</h2>
      <p>${esc(promotion.summary)}</p>
      <div class="voucher-code"><strong>${promotion.code}</strong><button class="button button-dark" data-use-promo="${promotion.code}">Dùng mã →</button></div>
    </article>`;
  }).join('');
}

export function renderSuccess() {
  const order = state.lastOrder;
  $('#success-order').innerHTML = order
    ? `<p><span>Mã đơn</span><strong>${esc(order.id)}</strong></p><p><span>Số lượng</span><strong>${esc(order.units)} ly</strong></p><p><span>Thanh toán</span><strong>Mô phỏng khi nhận hàng</strong></p><p><span>Tổng cộng</span><strong>${money(Number(order.total) || 0)} đ</strong></p>`
    : '<p>Chưa có đơn mô phỏng trong phiên này.</p>';
  $('#track-last').hidden = !order;
  if (order) $('#track-last').href = `#track/${encodeURIComponent(order.id)}`;
}

function historyStatus(order) {
  if (order.status === 'cancelled') return 'cancelled';
  const fulfilment =
    order.fulfilment?.method === 'pickup' ? order.fulfilment : { method: 'delivery' };
  return orderProgress({ createdAt: order.createdAt, fulfilment }, new Date()).status;
}

function historyItem(item) {
  const product = productOf(item.id);
  if (!product) return '';
  return `<div><img src="${product.thumb}" alt="${esc(product.name)}"><p><strong>${esc(product.name)}</strong><span>${esc(item.qty)} ly · size ${esc(item.size)} · ${esc(item.sugar)}% ngọt · ${esc(item.ice)}% đá</span></p></div>`;
}

const STORE_NAMES = { studio: 'Mộc Studio', garden: 'Mộc Garden' };

export function renderHistory() {
  if (!state.history.length) {
    $('#order-history').innerHTML =
      '<div class="empty-state"><span>☕</span><h3>Một chút Mộc đang chờ bạn.</h3><p>Chưa có đơn mô phỏng nào được lưu trên trình duyệt này.</p><a class="button button-dark" href="#menu">Khám phá thực đơn ↗</a></div>';
    return;
  }
  $('#order-history').innerHTML = state.history
    .map((order, index) => {
      const status = historyStatus(order);
      const place = STORE_NAMES[order.fulfilment?.storeId];
      const track = ORDER_ID.test(order.id)
        ? `<a class="button button-dark" href="#track/${order.id}">Theo dõi đơn →</a>`
        : '';
      return `<article class="history-card">
        <header><div><span class="eyebrow">${esc(order.id)}</span><h2>${new Date(order.createdAt).toLocaleString('vi-VN')}</h2></div><span class="order-badge ${status}">${STATUS_LABELS[status]}</span></header>
        <div class="history-items">${order.items.map(historyItem).join('')}</div>
        <footer><div><p>${place ? `Nhận tại ${place}` : 'Giao hàng mô phỏng'}</p><strong>${money(Number(order.total) || 0)} đ</strong></div><div class="history-actions"><button class="button button-outline" data-reorder="${index}">Đặt lại các món ↗</button>${track}</div></footer>
      </article>`;
    })
    .join('');
}
