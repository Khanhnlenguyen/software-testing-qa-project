import { products } from '/domain/catalog.mjs';
import { arrivalOdds, deliver, drawLuck, tally, TIMEOUT_MS } from '/domain/network/simulator.mjs';
import { createMemoryStore } from '/orders/memory-store.mjs';
import { createOrderService } from '/orders/order-service.mjs';
import { $, $$, esc, money } from './dom.js';
import { motionAllowed } from './effects.js';

const CROWD = 1000;
/** Mỗi mili giây trên đồng hồ ảo dài bấy nhiêu đơn vị trên hình, và phát lại nhanh gấp chừng này. */
const PITCH = 0.044;
const SPEED = 1.5;
const LEFT = 58;
const RIGHT = 342;
const TOP = 26;

const BODY = {
  customer: { name: 'Khách Thử', phone: '0900000000', address: 'Địa chỉ tổng hợp 09', note: '' },
  items: [
    { id: 'matcha', size: 'M', sugar: '50', ice: '100', note: '', qty: 1 },
    { id: 'coffee', size: 'M', sugar: '50', ice: '100', note: '', qty: 1 },
  ],
  promo: '',
  fulfilment: { method: 'delivery' },
};
const LOST = 0;
const FINE = 0.99;
const SCENES = {
  reply: [FINE, LOST, 0.4, 0.3, FINE, FINE, 0.5, 0.4],
  request: [LOST, FINE, 0.5, 0.4, FINE, FINE, 0.3, 0.5],
  storm: [FINE, LOST, 0.3, 0.4, LOST, FINE, 0.6, 0.4, FINE, LOST, 0.4, 0.2, FINE, FINE, 0.3, 0.6],
};
const percent = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 1 });

const LANES = [
  { id: 'keyed', keyFor: (session) => () => session },
  { id: 'unkeyed', keyFor: (session) => (attempt) => `${session}-${attempt}` },
];
let frame = 0;
let busy = false;

const settings = () => ({
  loss: Number($('#loss').value) / 100,
  retries: Number($('#retries').value),
});
const newServer = () =>
  createOrderService({ products, store: createMemoryStore({ maxOrders: 20_000 }) });

function renderSettings() {
  const { loss, retries } = settings();
  $('#loss-value').textContent = percent.format(loss);
  $('#retries-value').textContent = `${retries} lần`;
  const odds = arrivalOdds({ loss, retries });
  const charged = odds.slice(2).reduce((sum, chance) => sum + chance, 0);
  $('#theory').textContent =
    `Theo xác suất, cứ 1.000 khách thì khoảng ${money(Math.round(charged * 1000))} người bị ghi trùng đơn nếu không có khóa.`;
}

const y = (at) => TOP + at * PITCH;
const envelope = (kind) =>
  `<g class="packet ${kind}"><rect x="-10" y="-7" width="20" height="14" rx="2"/><path d="m-10-6 10 8 10-8"/></g>`;

/** Một mũi tên có gói tin chạy dọc theo; gói rơi giữa đường thì mũi tên dừng ở chỗ rơi. */
function arrow({ type, at, until }, lost) {
  const [from, to] = type === 'send' ? [LEFT, RIGHT] : [RIGHT, LEFT];
  const end = lost ? from + (to - from) * 0.55 : to;
  const kind = type === 'send' ? 'request' : 'response';
  return `<g data-from="${at}" data-to="${until}" data-x="${from},${end}" data-y="${y(at)},${y(until)}">
    <line class="${kind}" x1="${from}" y1="${y(at)}" x2="${from}" y2="${y(at)}"/>${envelope(kind)}
    ${lost ? `<path class="drop" d="M${end - 7} ${y(until) - 7}l14 14m0-14-14 14"/>` : ''}</g>`;
}

const mark = (at, x, text, kind, anchor = 'start') =>
  `<text class="mark ${kind}" data-from="${at}" x="${x}" y="${y(at) + 5}" text-anchor="${anchor}">${text}</text>`;

function drawing({ events }, height) {
  const parts = events.map((event, index) => {
    const lost = ['request-lost', 'response-lost'].includes(events[index + 1]?.type);
    if (event.type === 'send' || event.type === 'reply') return arrow(event, lost);
    if (event.type === 'arrive')
      return `<circle class="${event.created ? 'created' : 'replayed'}" data-from="${event.at}" cx="${RIGHT}" cy="${y(event.at)}" r="7"/>${mark(event.at, RIGHT + 14, event.created ? 'Ghi đơn mới' : 'Trả đơn cũ', event.created ? 'new' : 'old')}`;
    if (event.type === 'timeout')
      return `<path class="wait" data-from="${event.at - 1100}" d="M${LEFT} ${y(event.at - TIMEOUT_MS) + 8}h-16v${TIMEOUT_MS * PITCH - 12}h12"/>${mark(event.at - 1100, LEFT - 22, 'Chờ', 'old', 'end')}`;
    if (event.type === 'confirm')
      return `<circle class="done" data-from="${event.at}" cx="${LEFT}" cy="${y(event.at)}" r="7"/>`;
    if (event.type === 'give-up') return mark(event.at - 400, LEFT + 12, 'Hết lượt gửi lại', 'new');
    return '';
  });
  return `<svg viewBox="0 0 450 ${height}" role="img" aria-label="${esc(story({ events }))}">
    <text class="lane" x="${LEFT}" y="12" text-anchor="middle">Khách</text><text class="lane" x="${RIGHT}" y="12" text-anchor="middle">Máy chủ</text>
    <line class="life" x1="${LEFT}" x2="${LEFT}" y1="${TOP - 6}" y2="${height}"/><line class="life" x1="${RIGHT}" x2="${RIGHT}" y1="${TOP - 6}" y2="${height}"/>
    ${parts.join('')}</svg>`;
}

/** Kể lại diễn biến bằng chữ cho người dùng trình đọc màn hình. */
function story({ events }) {
  const TEXT = {
    'request-lost': 'yêu cầu bị rớt',
    'response-lost': 'câu trả lời bị rớt',
    confirm: 'khách nhận được xác nhận',
    'give-up': 'khách hết lượt gửi lại',
  };
  return events
    .map((event) => {
      if (event.type === 'arrive')
        return event.created ? 'máy chủ ghi đơn mới' : 'máy chủ trả lại đơn cũ';
      if (event.type === 'send') return `lần gửi ${event.attempt + 1}`;
      return TEXT[event.type];
    })
    .filter(Boolean)
    .join(', ');
}

function ledger(run) {
  const charged = run.orders.reduce((sum, order) => sum + order.total, 0);
  const receipts = run.events
    .filter((event) => event.type === 'arrive' && event.created)
    .map(
      ({ at, order }) =>
        `<li data-from="${at}"><span>${order.id}</span><b>${money(order.total)} đ</b></li>`,
    )
    .join('');
  const verdict = {
    0: 'Không đơn nào được ghi. Khách biết là chưa đặt được.',
    1: run.confirmed
      ? 'Một đơn, một lần tính tiền.'
      : 'Đơn đã được ghi nhưng khách không nhận được xác nhận.',
  }[run.orders.length];
  return `<ul>${receipts}</ul><p class="bill ${run.orders.length > 1 ? 'over' : ''}" data-from="${run.duration}">${
    verdict ?? `Khách bị tính ${money(charged)} đ cho một lần đặt ${money(run.orders[0].total)} đ.`
  }</p>`;
}

function show(root, now) {
  for (const node of $$('[data-from]', root)) {
    const from = Number(node.dataset.from);
    node.classList.toggle('shown', now >= from);
    if (!node.dataset.to) continue;
    const t = Math.min(1, Math.max(0, (now - from) / (Number(node.dataset.to) - from)));
    const [x1, x2] = node.dataset.x.split(',').map(Number);
    const [y1, y2] = node.dataset.y.split(',').map(Number);
    const [px, py] = [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
    const line = $('line', node);
    line.setAttribute('x2', px);
    line.setAttribute('y2', py);
    $('.packet', node).setAttribute('transform', `translate(${px} ${py})`);
    node.classList.toggle('landed', t === 1);
  }
}

async function runOnce(scene) {
  cancelAnimationFrame(frame);
  for (const button of $$('[data-scene]'))
    button.setAttribute('aria-pressed', String(button.dataset.scene === scene));
  const random = SCENES[scene];
  const { loss, retries } = settings();
  const luck = random
    ? drawLuck({
        loss: 0.5,
        retries: random.length / 4 - 1,
        random: (
          (list) => () =>
            list.shift()
        )([...random]),
      })
    : drawLuck({ loss, retries });
  const session = crypto.randomUUID();
  const runs = await Promise.all(
    LANES.map(({ keyFor }) => {
      const server = newServer();
      return deliver({ luck, keyFor: keyFor(session), place: (key) => server.place(key, BODY) });
    }),
  );
  const duration = Math.max(...runs.map((run) => run.duration));
  const height = Math.max(210, y(duration) + 22);
  LANES.forEach(({ id }, index) => {
    $(`#${id} .wire`).innerHTML = drawing(runs[index], height);
    $(`#${id} .ledger`).innerHTML = ledger(runs[index]);
  });
  const stage = $('#stage');
  if (!motionAllowed()) return show(stage, Infinity);
  const begin = performance.now();
  const tick = (time) => {
    const now = (time - begin) * SPEED;
    show(stage, now);
    if (now <= duration + 50) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}

const COLUMNS = 50;
const CELL = 9;
function field(counts) {
  const cells = counts
    .map((count, index) => {
      const kind = count > 1 ? 'twice' : count === 1 ? 'once' : 'none';
      return `<rect class="${kind}" x="${(index % COLUMNS) * CELL}" y="${Math.floor(index / COLUMNS) * CELL}" width="7" height="7" rx="1.5"/>`;
    })
    .join('');
  return `<svg viewBox="0 0 ${COLUMNS * CELL} ${(CROWD / COLUMNS) * CELL}" aria-hidden="true">${cells}</svg>`;
}

function crowdSummary(counts, extra, odds) {
  const table = tally(counts);
  const twice = table.slice(2).reduce((sum, value) => sum + value, 0);
  const rows = [
    ['Đặt đúng một đơn', money(table[1] ?? 0)],
    ['Không đặt được', money(table[0] ?? 0)],
    ['Bị ghi trùng đơn', money(twice)],
    ['Tiền thu thừa', `${money(extra)} đ`],
  ];
  const theory = odds.slice(2).reduce((sum, chance) => sum + chance, 0);
  return `<p class="big ${twice ? 'over' : ''}">${money(twice)} <small>khách bị ghi trùng đơn</small></p>${field(counts)}
    <dl>${rows.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
    <p class="note">Lý thuyết dự đoán ${percent.format(theory)} khách bị trùng, lượt này là ${percent.format(twice / CROWD)}.</p>`;
}

async function runCrowd() {
  if (busy) return;
  busy = true;
  const button = $('#crowd');
  button.disabled = true;
  const { loss, retries } = settings();
  const servers = LANES.map(newServer);
  const counts = LANES.map(() => []);
  const extra = LANES.map(() => 0);
  const begin = performance.now();
  for (let customer = 0; customer < CROWD; customer++) {
    const luck = drawLuck({ loss, retries });
    const runs = await Promise.all(
      LANES.map(({ keyFor }, lane) =>
        deliver({
          luck,
          keyFor: keyFor(`khach-${customer}`),
          place: (key) => servers[lane].place(key, BODY),
        }),
      ),
    );
    runs.forEach(({ orders }, lane) => {
      counts[lane].push(orders.length);
      extra[lane] += orders.slice(1).reduce((sum, order) => sum + order.total, 0);
    });
    if (customer % 100 === 99) {
      $('#crowd-status').textContent = `${money(customer + 1)} trên ${money(CROWD)} khách.`;
      await new Promise((resolve) => setTimeout(resolve));
    }
  }
  const odds = arrivalOdds({ loss, retries });
  const collapsed = [odds[0], 1 - odds[0]];
  $('#crowd-keyed').innerHTML = crowdSummary(counts[0], extra[0], collapsed);
  $('#crowd-unkeyed').innerHTML = crowdSummary(counts[1], extra[1], odds);
  $('#crowd-result').hidden = false;
  $('#crowd-status').textContent =
    `${money(CROWD)} khách, rớt gói ${percent.format(loss)}, gửi lại tối đa ${retries} lần, chạy trong ${money(Math.round(performance.now() - begin))} ms.`;
  button.disabled = false;
  busy = false;
}

for (const input of $$('#settings input')) input.addEventListener('input', renderSettings);
for (const button of $$('[data-scene]'))
  button.addEventListener('click', () => runOnce(button.dataset.scene));
$('#crowd').addEventListener('click', runCrowd);
renderSettings();
await runOnce('reply');
$('main').dataset.ready = '';
