import { parseOrderId } from '/domain/order-id.mjs';
import { STATUS_LABELS } from '/domain/order-status.mjs';
import { $, esc, icon, money, time, toast } from './dom.js';
import { productOf, updateHistory } from './shop-state.js';

const HINTS = {
  received: 'Mộc vừa nhận đơn. Bạn vẫn có thể hủy trước khi quầy bắt đầu pha chế.',
  preparing: 'Quầy đang pha chế nên đơn không thể hủy nữa.',
  delivering: 'Đơn đang trên đường mô phỏng tới bạn.',
  ready: 'Đồ uống đã sẵn sàng tại quầy.',
  completed: 'Hành trình đã hoàn tất. Cảm ơn bạn đã ghé Mộc.',
  cancelled: 'Đơn đã được hủy theo yêu cầu của bạn.',
};

let refreshTimer;
let currentId = null;
let clockOffset = 0;

async function request(path, init) {
  const response = await fetch(`/api/orders/${path}`, init);
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.message), { status: response.status });
  // Đồng hồ của khách có thể lệch; mốc thời gian phải so với đồng hồ máy chủ.
  const serverTime = Date.parse(response.headers.get('date'));
  if (serverTime) clockOffset = serverTime - Date.now();
  return data;
}

function timeline({ status, stages }) {
  const now = Date.now() + clockOffset;
  const items = stages.map((stage) => {
    const done = Date.parse(stage.at) <= now || stage.status === status;
    const current = stage.status === status;
    return `<li class="${done ? 'done' : ''} ${current ? 'current' : ''}" ${current ? 'aria-current="step"' : ''}>
      <span class="stage-icon">${icon(stage.status)}</span>
      <strong>${STATUS_LABELS[stage.status]}</strong>
      <small>${done ? time(stage.at) : `dự kiến ${time(stage.at)}`}</small>
    </li>`;
  });
  return `<ol class="timeline ${status}">${items.join('')}</ol>`;
}

const itemLine = ({ id, size, sugar, ice, qty }) =>
  `<li><span>${qty} × ${esc(productOf(id)?.name ?? id)}</span><small>Size ${esc(size)} · ${esc(sugar)}% ngọt · ${esc(ice)}% đá</small></li>`;

function render(order) {
  $('#track-result').innerHTML = `<article class="track-card ${order.status}">
    <header><div><span class="eyebrow">${esc(order.id)}</span><h2>${STATUS_LABELS[order.status]}</h2></div>
      ${order.cancellable ? '<button class="button button-outline" id="cancel-order">Hủy đơn này</button>' : ''}</header>
    <p class="track-hint">${HINTS[order.status]}</p>
    ${timeline(order)}
    <div class="track-summary"><ul>${order.items.map(itemLine).join('')}</ul><p><span>Tổng cộng${order.promo ? ` · ${esc(order.promo)}` : ''}</span><strong>${money(order.total)} đ</strong></p></div>
  </article>`;
}

/** Chỉ hỏi lại máy chủ khi tới mốc kế tiếp, thay vì hỏi liên tục mỗi vài giây. */
function scheduleRefresh({ status, stages }) {
  clearTimeout(refreshTimer);
  if (status === 'cancelled') return;
  const now = Date.now() + clockOffset;
  const next = stages.find((stage) => Date.parse(stage.at) > now);
  if (next) refreshTimer = setTimeout(() => show(currentId), Date.parse(next.at) - now + 1000);
}

function apply(order) {
  updateHistory(order);
  render(order);
  scheduleRefresh(order);
}

function renderError(error) {
  const offline = error.status === undefined;
  $('#track-result').innerHTML =
    `<div class="empty-state"><span>${offline ? '⌁' : '☕'}</span><h3>${offline ? 'Chưa kết nối được máy chủ.' : 'Không tìm thấy đơn hàng.'}</h3><p>${offline ? 'Kiểm tra mạng rồi thử lại.' : 'Mã chưa đúng hoặc đơn đã hết thời gian lưu. Đơn mô phỏng chỉ được giữ tối đa 24 giờ.'}</p></div>`;
}

async function show(id) {
  currentId = id;
  try {
    const order = await request(encodeURIComponent(id));
    if (currentId === id) apply(order);
  } catch (error) {
    if (currentId === id) renderError(error);
  }
}

/** Gọi mỗi khi chuyển trang; `raw` là phần sau #track/ hoặc null khi rời trang theo dõi. */
export function trackOrder(raw) {
  clearTimeout(refreshTimer);
  currentId = null;
  if (raw === null) return;
  $('#track-code').value = raw;
  $('#track-error').textContent = '';
  $('#track-result').innerHTML = '';
  if (!raw) return;
  const id = parseOrderId(raw);
  if (id) show(id);
  else $('#track-error').textContent = 'Mã đơn gồm 10 ký tự, ví dụ MOC-8SPK6-1MYBQ.';
}

$('#track-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const raw = $('#track-code').value.trim();
  const hash = `#track/${encodeURIComponent(parseOrderId(raw) ?? raw)}`;
  if (location.hash === hash) trackOrder(parseOrderId(raw) ?? raw);
  else location.hash = hash;
});

$('#track-result').addEventListener('click', async (event) => {
  const button = event.target.closest('#cancel-order');
  if (!button) return;
  button.disabled = true;
  const id = currentId;
  try {
    apply(await request(`${encodeURIComponent(id)}/cancel`, { method: 'POST' }));
    toast('Đã hủy đơn mô phỏng.');
  } catch (error) {
    toast(error.status ? error.message : 'Chưa hủy được. Kiểm tra mạng rồi thử lại.');
    show(id);
  }
});
