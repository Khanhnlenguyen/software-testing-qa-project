import { normalizeFulfilment, validateCustomer } from '/domain/shop-logic.mjs';
import { $, $$ } from './dom.js';
import { renderCart, renderCheckout } from './shop-render.js';
import { persistCart, quote, recordOrder, state } from './shop-state.js';

const form = $('#checkout-form');
const submit = $('#place-order');

function showFieldErrors(errors) {
  for (const node of $$('[data-error]')) node.textContent = errors[node.dataset.error] ?? '';
  for (const input of $$('input', form)) input.classList.toggle('invalid', !!errors[input.name]);
}

/** Cùng một nội dung luôn dùng lại cùng một khóa, để gửi lại không sinh đơn thứ hai. */
function idempotencyKey(payload) {
  const content = JSON.stringify(payload);
  if (state.pending?.content !== content) state.pending = { content, key: crypto.randomUUID() };
  return state.pending.key;
}

async function send(payload) {
  let response;
  try {
    response = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey(payload),
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Chưa nhận được xác nhận. Kiểm tra kết nối rồi gửi lại cùng thông tin.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Đơn chưa được xác nhận. Bạn có thể thử lại.');
  return data;
}

function setBusy(busy) {
  state.busy = busy;
  submit.disabled = busy || !state.cart.length;
  submit.innerHTML = busy
    ? 'Đang ghi nhận đơn mô phỏng...'
    : 'Xác nhận đơn mô phỏng <span>→</span>';
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (state.busy || !state.cart.length) return;
  const customer = validateCustomer(Object.fromEntries(new FormData(form)), state.fulfilment);
  showFieldErrors(customer.errors);
  $('#checkout-error').textContent = '';
  if (!customer.valid) {
    $(`[name="${Object.keys(customer.errors)[0]}"]`, form).focus();
    return;
  }
  setBusy(true);
  try {
    const order = await send({
      customer: customer.value,
      items: state.cart,
      promo: quote().promo,
      fulfilment: state.fulfilment,
    });
    recordOrder(order, state.cart);
    Object.assign(state, { cart: [], promo: '', pending: null });
    persistCart();
    renderCart();
    location.hash = 'success';
  } catch (error) {
    $('#checkout-error').textContent = error.message;
  } finally {
    setBusy(false);
    renderCheckout();
  }
});

form.addEventListener('input', ({ target }) => {
  const message = $(`[data-error="${target.name}"]`);
  if (message) message.textContent = '';
  target.classList.remove('invalid');
  $('#checkout-error').textContent = '';
});

function changeFulfilment(method) {
  state.fulfilment = normalizeFulfilment({ method, storeId: $('#pickup-store').value });
  persistCart();
  renderCart();
  renderCheckout();
}
for (const input of $$('[name="fulfilment-method"]'))
  input.addEventListener('change', () => changeFulfilment(input.value));
$('#pickup-store').addEventListener('change', () => changeFulfilment('pickup'));
