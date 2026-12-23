import { money } from './dom.js';

/** Bản công khai không mở các tuyến đo tải, nên chỉ xem lại số liệu đã đo trên máy cục bộ. */
let resultsUrl = '/api/results';

for (const [id, delta] of [
  ['decrease', -1],
  ['increase', 1],
])
  document.querySelector('#' + id).addEventListener('click', () => {
    quantity.value = Math.min(10, Math.max(1, Number(quantity.value || 1) + delta));
    quantity.dispatchEvent(new Event('change'));
  });
for (const link of document.querySelectorAll('.sidebar nav a[href^="#"]'))
  link.addEventListener('click', () => {
    document
      .querySelectorAll('.sidebar nav a[href^="#"]')
      .forEach((x) => x.classList.toggle('active', x === link));
  });
document
  .querySelectorAll('.sidebar nav a[href^="#"]')
  .forEach((link) => link.classList.toggle('active', link.hash === (location.hash || '#overview')));

const statusNode = document.querySelector('#network-status');
const quantity = document.querySelector('#quantity');
function calculateTotal(qty, price) {
  const total = qty * price;
  return total;
}
document.querySelector('#order-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const qty = Number(quantity.value);
  if (!Number.isInteger(qty) || qty < 1 || qty > 10) return;
  const total = calculateTotal(qty, 45000);
  document
    .querySelector('#total')
    .replaceChildren(
      document.createTextNode(money(total) + ' '),
      Object.assign(document.createElement('small'), { textContent: 'đồng' }),
    );
  const draft = { quantity: qty, note: document.querySelector('#note').value, total };
  localStorage.setItem('devtools-lab-draft', JSON.stringify(draft));
  document.querySelector('#draft-status').textContent = 'Đã lưu bản nháp trên trình duyệt.';
  console.info('[DevTools Lab] Tính và lưu bản nháp', draft);
});
document.querySelector('#catalog').addEventListener('click', async () => {
  try {
    const response = await fetch('/api/products');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    document.querySelector('#products').replaceChildren(
      ...data.products.map((p) => {
        const card = document.createElement('article');
        card.className = 'product';
        const art = document.createElement('div');
        art.className = 'product-art ' + (p.imageClass || '');
        const photo = document.createElement('img');
        photo.src = p.image;
        photo.alt = p.name;
        photo.loading = 'lazy';
        art.append(photo);
        const info = document.createElement('div');
        info.className = 'product-info';
        const tag = document.createElement('small');
        tag.textContent = p.categoryName;
        const name = document.createElement('h4');
        name.textContent = p.name;
        const price = document.createElement('div');
        price.className = 'product-price';
        price.append(
          document.createTextNode(money(p.price) + ' đ'),
          Object.assign(document.createElement('small'), { textContent: 'Dữ liệu API' }),
        );
        info.append(tag, name, price);
        card.append(art, info);
        return card;
      }),
    );
    statusNode.className = '';
    statusNode.textContent = `HTTP 200 · Đã tải ${data.products.length} sản phẩm.`;
    console.info('[DevTools Lab] Danh mục tải thành công', data);
  } catch (error) {
    statusNode.className = 'error';
    statusNode.textContent = 'Không tải được danh mục. Kiểm tra kết nối và thử lại.';
    console.warn('[DevTools Lab] Đã xử lý tình huống kết nối', error.message);
  }
});
document.querySelector('#work').addEventListener('click', async () => {
  const start = performance.now();
  try {
    const response = await fetch('/api/work');
    const data = await response.json();
    statusNode.className = '';
    statusNode.textContent = `HTTP ${response.status} · server ${data.serverMs.toFixed(1)} ms · trình duyệt ${(performance.now() - start).toFixed(1)} ms`;
    console.info('[DevTools Lab] API work', data);
  } catch {
    statusNode.className = 'error';
    statusNode.textContent = 'Yêu cầu chưa hoàn tất; có thể thử lại.';
  }
});
document.querySelector('#render').addEventListener('click', () => {
  performance.mark('lab-render-start');
  const start = performance.now();
  while (performance.now() - start < 180) {
    Math.sqrt(Math.random());
  }
  performance.mark('lab-render-end');
  performance.measure('Lab: tác vụ CPU chủ động', 'lab-render-start', 'lab-render-end');
  statusNode.textContent = 'Đã chạy tác vụ CPU chủ động 180 ms để quan sát trên Performance.';
});
async function showResults() {
  const response = await fetch(resultsUrl);
  const raw = await response.json();
  const rows = raw.filter(
    (x) =>
      x &&
      [1, 10, 30].includes(x.users) &&
      Number.isFinite(x.total) &&
      typeof x.endedAt === 'string',
  );
  rows.sort((a, b) => a.endedAt.localeCompare(b.endedAt));
  const latest = new Map();
  for (const row of rows) latest.set(row.users, row);
  if (!rows.length) return;
  const newest = rows.at(-1);
  document.querySelector('#latest-pass').textContent = `${newest.passed} / ${newest.total}`;
  document.querySelector('#latest-detail').textContent =
    `${newest.users} luồng HTTP · ${newest.failed} lỗi`;
  const values = [...latest.values()].sort((a, b) => a.users - b.users);
  const maximum = Math.max(...values.map((x) => x.p95Ms));
  document.querySelector('#comparison-chart').replaceChildren(
    ...values.map((row) => {
      const outer = document.createElement('div');
      outer.className = 'chart-row';
      const label = document.createElement('span');
      label.textContent = row.users + ' luồng';
      const track = document.createElement('div');
      track.className = 'chart-track';
      const fill = document.createElement('div');
      fill.className = 'chart-fill';
      fill.style.width = (row.p95Ms / maximum) * 100 + '%';
      track.append(fill);
      const value = document.createElement('span');
      value.className = 'chart-value';
      value.textContent = row.p95Ms.toFixed(1) + ' ms';
      outer.append(label, track, value);
      return outer;
    }),
  );
  document.querySelector('#load-results').replaceChildren(
    ...[...latest.values()]
      .sort((a, b) => a.users - b.users)
      .map((row) => {
        const tr = document.createElement('tr');
        for (const text of [
          row.users,
          row.total,
          `${row.passed} / ${row.failed}`,
          row.meanMs.toFixed(1),
          row.p95Ms.toFixed(1),
          row.requestsPerSecond.toFixed(1),
        ]) {
          const td = document.createElement('td');
          td.textContent = text;
          tr.append(td);
        }
        return tr;
      }),
  );
}
for (const button of document.querySelectorAll('.load'))
  button.addEventListener('click', async () => {
    const buttons = [...document.querySelectorAll('.load')];
    buttons.forEach((b) => {
      b.disabled = true;
      b.classList.toggle('selected', b === button);
    });
    document.querySelector('.load-notice').classList.add('running');
    try {
      const response = await fetch('/api/load', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ users: Number(button.dataset.users) }),
      });
      if (response.status !== 202) throw new Error('Không khởi động được kịch bản');
      document.querySelector('#load-status').textContent =
        `Đang chạy ${button.dataset.users} luồng HTTP...`;
      let job;
      do {
        await new Promise((r) => setTimeout(r, 350));
        job = await (await fetch('/api/load')).json();
      } while (job.status === 'running');
      if (job.status !== 'complete') throw new Error('Kịch bản chưa hoàn tất');
      document.querySelector('#load-status').textContent =
        `Hoàn tất ${job.users} luồng · ${job.passed}/${job.total} yêu cầu đạt · ${job.failed} lỗi.`;
      await showResults();
      console.info('[DevTools Lab] Kịch bản tải hoàn tất', {
        users: job.users,
        passed: job.passed,
        failed: job.failed,
        p95Ms: job.p95Ms,
      });
    } catch (error) {
      document.querySelector('#load-status').textContent = error.message;
    } finally {
      buttons.forEach((b) => (b.disabled = false));
      document.querySelector('.load-notice').classList.remove('running');
    }
  });
try {
  const saved = JSON.parse(localStorage.getItem('devtools-lab-draft') || 'null');
  if (saved) {
    quantity.value = saved.quantity;
    document.querySelector('#note').value = saved.note;
    document
      .querySelector('#total')
      .replaceChildren(
        document.createTextNode(money(saved.total) + ' '),
        Object.assign(document.createElement('small'), { textContent: 'đồng' }),
      );
    document.querySelector('#draft-status').textContent = 'Đã khôi phục bản nháp sau tải lại.';
  }
} catch {
  // Bản nháp hỏng không được chặn trang; người dùng chỉ cần nhập lại.
}
function usePublicMode() {
  resultsUrl = '/data/load-results.json';
  for (const button of document.querySelectorAll('.load, #work')) button.disabled = true;
  document.querySelector('#load-status').textContent =
    'Đo tải chỉ chạy trên máy cục bộ. Bảng bên cạnh là số liệu đã đo và lưu trong dự án.';
}

async function initialize() {
  const health = await fetch('/api/health').then(
    (response) => response.json(),
    () => ({ runtime: 'offline' }),
  );
  document.querySelector('#environment').textContent =
    { node: 'MÁY CỤC BỘ', netlify: 'WEB CÔNG KHAI' }[health.runtime] ?? 'NGOẠI TUYẾN';
  if (health.runtime !== 'node') usePublicMode();
  await showResults();
  console.info('[DevTools Lab] Ứng dụng sẵn sàng', health);
}
initialize();
