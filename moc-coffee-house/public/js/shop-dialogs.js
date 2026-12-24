import { selectProducts } from '/domain/product-search.mjs';
import { RULES } from '/domain/rules.mjs';
import { unitPriceOf } from '/domain/shop-logic.mjs';
import { $, $$, esc, money } from './dom.js';
import { rollMoney, withTransition } from './effects.js';
import { renderCart } from './shop-render.js';
import { productOf, state } from './shop-state.js';

const drawer = $('#cart-drawer');

export function openCart() {
  renderCart();
  $('#cart-overlay').hidden = false;
  drawer.hidden = false;
  document.body.classList.add('locked');
  $('#close-cart').focus();
}

export function closeCart() {
  if (drawer.hidden) return;
  $('#cart-overlay').hidden = true;
  drawer.hidden = true;
  document.body.classList.remove('locked');
  $('#open-cart').focus();
}

/** Giữ tiêu điểm bàn phím trong giỏ hàng khi giỏ đang mở. */
function trapFocus(event) {
  const nodes = $$('button:not(:disabled),input,a[href]', drawer).filter(
    (node) => node.getClientRects().length,
  );
  const [first, last] = [nodes[0], nodes.at(-1)];
  const [edge, target] = event.shiftKey ? [first, last] : [last, first];
  if (document.activeElement !== edge) return;
  event.preventDefault();
  target.focus();
}

document.addEventListener('keydown', (event) => {
  if (drawer.hidden) return;
  if (event.key === 'Escape') closeCart();
  if (event.key === 'Tab') trapFocus(event);
});

const optionGroup = (name, title, values, selected) =>
  `<fieldset class="option-group"><legend>${title}</legend><div>${values
    .map(
      ([value, label]) =>
        `<label><input type="radio" name="${name}" value="${value}" ${value === selected ? 'checked' : ''}><span>${label}</span></label>`,
    )
    .join('')}</div></fieldset>`;

/**
 * Mở hộp chi tiết. `onAdd` nhận món đã chọn và trả về true nếu thêm được vào giỏ;
 * `source` là phần tử vừa bấm, dùng làm điểm xuất phát của chuyển cảnh.
 */
export function openDetail(id, onAdd, source) {
  const product = productOf(id);
  if (!product) return;
  let qty = 1;
  closeCart();
  $('#search-dialog').close();
  $('#product-detail').innerHTML = `<div class="detail-grid">
    <div class="detail-image"><img src="${product.image}" alt="${esc(product.name)}"></div>
    <form class="detail-body" id="detail-form">
      <span class="eyebrow">${esc(product.categoryName)} · ${esc(product.tag)}</span>
      <h2>${esc(product.name)}</h2>
      <strong id="detail-unit-price" class="detail-price">${money(product.price)} đ</strong>
      <p class="detail-description">${esc(product.description)}</p>
      <div class="flavor-notes">${product.notes.map((note) => `<span>${esc(note)}</span>`).join('')}</div>
      ${optionGroup(
        'size',
        'Chọn kích cỡ',
        [
          ['M', 'M · Tiêu chuẩn'],
          ['L', `L · +${money(RULES.sizeLSurcharge)} đ`],
        ],
        'M',
      )}
      ${optionGroup(
        'sugar',
        'Độ ngọt',
        [
          ['0', 'Không đường'],
          ['50', '50% ngọt'],
          ['100', '100% ngọt'],
        ],
        '50',
      )}
      ${optionGroup(
        'ice',
        'Lượng đá',
        [
          ['0', 'Không đá'],
          ['50', 'Ít đá'],
          ['100', 'Đá tiêu chuẩn'],
        ],
        '100',
      )}
      <textarea name="note" class="detail-note" maxlength="${RULES.itemNoteMax}" rows="2" aria-label="Ghi chú riêng cho món" placeholder="Ghi chú riêng cho món (nếu có)..."></textarea>
      <div class="detail-actions">
        <div class="quantity-control"><button type="button" data-step="-1" aria-label="Giảm số lượng">−</button><output id="detail-qty">1</output><button type="button" data-step="1" aria-label="Tăng số lượng">+</button></div>
        <button class="button button-dark" type="submit">Thêm vào giỏ <span id="detail-add-price">${money(product.price)} đ</span></button>
      </div>
    </form>
  </div>`;

  const form = $('#detail-form');
  const refresh = () => {
    const unit = unitPriceOf(product, new FormData(form).get('size'));
    rollMoney($('#detail-unit-price'), unit);
    rollMoney($('#detail-add-price'), unit * qty);
    $('#detail-qty').textContent = qty;
  };
  form.addEventListener('change', refresh);
  for (const button of $$('[data-step]', form))
    button.addEventListener('click', () => {
      qty = Math.min(RULES.maxQty, Math.max(RULES.minQty, qty + Number(button.dataset.step)));
      refresh();
    });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!onAdd({ id, ...Object.fromEntries(new FormData(form)), qty })) return;
    $('#product-dialog').close();
    openCart();
  });
  if ($('#product-dialog').open) return;
  revealDialog(source);
}

/** Ảnh trên thẻ món nở ra thành ảnh lớn trong hộp chi tiết. */
function revealDialog(source) {
  const image = source?.querySelector('img');
  if (image) image.style.viewTransitionName = 'drink-photo';
  withTransition(() => {
    if (image) image.style.viewTransitionName = '';
    $('.detail-image img').style.viewTransitionName = 'drink-photo';
    $('#product-dialog').showModal();
  });
}

function renderSearch() {
  const found = selectProducts(state.products, { query: $('#global-search').value });
  $('#search-results').innerHTML = found.length
    ? found
        .map(
          (product) =>
            `<button class="search-result" data-detail="${product.id}"><img src="${product.thumb}" alt="${esc(product.name)}"><span><strong>${esc(product.name)}</strong><small>${money(product.price)} đ · ${esc(product.categoryName)}</small></span></button>`,
        )
        .join('')
    : '<p class="search-empty">Chưa có thức uống phù hợp. Thử từ khóa khác nhé.</p>';
}

$('#open-search').addEventListener('click', () => {
  renderSearch();
  $('#search-dialog').showModal();
  $('#global-search').focus();
});
$('#global-search').addEventListener('input', renderSearch);
$('#close-search').addEventListener('click', () => $('#search-dialog').close());
$('#close-detail').addEventListener('click', () => $('#product-dialog').close());

// Nhấn vào vùng nền bên ngoài thì đóng hộp thoại.
for (const dialog of $$('.product-dialog,.search-dialog'))
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    const inside =
      event.clientX >= box.left &&
      event.clientX <= box.right &&
      event.clientY >= box.top &&
      event.clientY <= box.bottom;
    if (!inside) dialog.close();
  });
