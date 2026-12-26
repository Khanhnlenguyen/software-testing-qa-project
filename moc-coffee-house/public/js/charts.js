/** Các thành phần biểu đồ nhỏ, dựng bằng DOM và SVG, không dùng thư viện ngoài. */
import { $ } from './dom.js';

const SVG = 'http://www.w3.org/2000/svg';

export const vi = (value, digits = 0) =>
  new Intl.NumberFormat('vi-VN', { maximumFractionDigits: digits }).format(value);
export const percent = (value) => `${vi(value, 1)}%`;

export function element(tag, { text, children = [], ...attributes } = {}) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  for (const [name, value] of Object.entries(attributes))
    if (value !== undefined && value !== false) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

function svg(tag, attributes = {}, text) {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

export function table(headers, rows) {
  return element('table', {
    children: [
      element('thead', {
        children: [
          element('tr', { children: headers.map((text) => element('th', { text, scope: 'col' })) }),
        ],
      }),
      element('tbody', {
        children: rows.map((cells) =>
          element('tr', { children: cells.map((text) => element('td', { text })) }),
        ),
      }),
    ],
  });
}

/** Chú giải dùng chung cho chuột và bàn phím. Giá trị đứng trước, tên đứng sau. */
export function setupTooltip() {
  const tooltip = $('#tooltip');
  const hide = () => (tooltip.hidden = true);
  const show = (target, x, y) => {
    const [value, label] = target.dataset.tip.split('|');
    tooltip.replaceChildren(element('strong', { text: value }), element('span', { text: label }));
    tooltip.hidden = false;
    const { width, height } = tooltip.getBoundingClientRect();
    const left = Math.min(Math.max(8, x - width / 2), innerWidth - width - 8);
    const top = y - height - 14 < 8 ? y + 20 : y - height - 14;
    tooltip.style.translate = `${left}px ${top}px`;
  };
  document.addEventListener('pointermove', (event) => {
    const target = event.target.closest?.('[data-tip]');
    if (target) show(target, event.clientX, event.clientY);
    else if (!document.activeElement?.matches('[data-tip]')) hide();
  });
  const showFocused = () => {
    const target = document.activeElement;
    if (!target?.matches('[data-tip]')) return hide();
    const box = target.getBoundingClientRect();
    return show(target, box.left + box.width / 2, box.top);
  };
  document.addEventListener('focusin', showFocused);
  document.addEventListener('focusout', hide);
  // Nhận tiêu điểm có thể làm trang tự cuộn, nên chú giải phải bám theo cột đang chọn.
  document.addEventListener('scroll', showFocused, { passive: true });
  document.addEventListener('keydown', (event) => event.key === 'Escape' && hide());
}

const mark = (className, tip, style) =>
  element('div', {
    class: className,
    style,
    tabindex: 0,
    role: 'img',
    'aria-label': tip.replace('|', ', '),
    'data-tip': tip,
  });

/** Các mốc tròn trên trục từ 0 tới `limit`, tối đa sáu mốc, giống cách Matplotlib chia trục. */
function ticks(limit) {
  const rough = limit / 6;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].find((value) => value * power >= rough) * power);
  return Array.from({ length: Math.floor(limit / step) + 1 }, (_, index) => index * step);
}

const tick = (value, at) => element('span', { class: 'tick', text: value, style: `--at:${at}` });

/**
 * Cột ngang. Mỗi dòng: { label, note, value, segments: [{ value, tone, tip }] }.
 * Mọi cột cùng bắt đầu từ 0 và dùng chung một trục. `room` chừa chỗ bên phải cho con số.
 */
export function bars(container, rows, { axis, room = 1.2 }) {
  const maximum = Math.max(
    ...rows.map((row) => row.segments.reduce((sum, segment) => sum + segment.value, 0)),
  );
  const limit = maximum * room;
  container.replaceChildren(
    ...rows.map((row) =>
      element('div', {
        class: 'bar-row',
        children: [
          element('span', {
            class: 'bar-label',
            children: [row.label, ...(row.note ? [element('small', { text: row.note })] : [])],
          }),
          element('div', {
            class: 'bar-track',
            children: [
              ...row.segments
                .filter((segment) => segment.value > 0)
                .map(({ value, tone = 'main', tip }) =>
                  mark(`bar ${tone}`, tip, `--size:${value / limit}`),
                ),
              element('span', { class: 'bar-value', text: row.value }),
            ],
          }),
        ],
      }),
    ),
    element('div', {
      class: 'bar-row axis-row',
      'aria-hidden': 'true',
      children: [
        element('span'),
        element('div', {
          class: 'bar-track',
          children: [
            ...ticks(limit).map((value) => tick(vi(value), value / limit)),
            element('span', { class: 'axis-name', text: axis }),
          ],
        }),
      ],
    }),
  );
}

export function columns(container, items) {
  const limit = Math.max(...items.map((item) => item.value)) * 1.15;
  container.replaceChildren(
    element('div', {
      class: 'columns-axis',
      'aria-hidden': 'true',
      children: ticks(limit).map((value) =>
        element('span', { text: vi(value), style: `--at:${value / limit}` }),
      ),
    }),
    element('div', {
      class: 'columns-plot',
      children: items.map(({ value, tip }) =>
        element('div', {
          class: 'column',
          children: [
            element('span', { class: 'column-value', text: vi(value) }),
            mark('column-bar', tip, `--size:${value / limit}`),
          ],
        }),
      ),
    }),
    element('div', {
      class: 'columns-labels',
      children: items.map(({ label, note }) =>
        element('span', { children: [label, element('small', { text: note })] }),
      ),
    }),
  );
}

/** Biểu đồ điểm trên trục từ `from` đến 100, có đường ngưỡng. */
export function dots(container, rows, { from, threshold, axis }) {
  const limit = 100.5;
  const place = (value) => (value - from) / (limit - from);
  container.style.setProperty('--threshold', `${place(threshold) * 100}%`);
  container.replaceChildren(
    ...rows.map(({ label, value, tip }) =>
      element('div', {
        class: 'dot-row',
        children: [
          element('span', { class: 'dot-label', text: label }),
          element('div', {
            class: 'dot-track',
            children: [mark('dot', tip, `left:${place(value) * 100}%`)],
          }),
          element('span', { class: 'dot-value', text: percent(value) }),
        ],
      }),
    ),
    element('div', {
      class: 'dot-row dot-axis',
      'aria-hidden': 'true',
      children: [
        element('span'),
        element('div', {
          class: 'dot-track',
          children: [
            ...Array.from({ length: Math.floor((100 - from) / 2) + 1 }, (_, index) =>
              tick(from + index * 2, place(from + index * 2)),
            ),
            element('span', { class: 'axis-name', text: axis }),
          ],
        }),
        element('span'),
      ],
    }),
  );
}

const WIDTH = 1000;
const HEIGHT = 112;
const TOP = 14;

/** Phân bố độ trễ của một mức tải. Các mức dùng chung trục hoành để so được với nhau. */
export function histogram({ bins, p95Ms, users }, { binMs, maximumMs, axis }) {
  const x = (ms) => (ms / maximumMs) * WIDTH;
  const peak = Math.max(...bins);
  const total = bins.reduce((sum, count) => sum + count, 0);
  const y = (count) => HEIGHT - (count / peak) * (HEIGHT - TOP);
  const root = svg('svg', {
    viewBox: `0 0 ${WIDTH} ${HEIGHT + (axis ? 46 : 2)}`,
    role: 'img',
    'aria-label': `Phân bố thời gian phản hồi ở ${users} luồng, P95 là ${vi(p95Ms, 1)} mili giây`,
  });
  bins.forEach((count, index) => {
    const left = x(index * binMs);
    const width = x((index + 1) * binMs) - left;
    if (count)
      root.append(
        svg('rect', { x: left, y: y(count), width, height: HEIGHT - y(count), class: 'bin' }),
      );
    const target = svg('rect', { x: left, y: 0, width, height: HEIGHT, class: 'hit' });
    target.dataset.tip = `${vi(count)} yêu cầu (${percent((count / total) * 100)})|${index * binMs}–${(index + 1) * binMs} ms`;
    root.append(target);
  });
  const near = p95Ms / maximumMs > 0.8;
  root.append(
    svg('line', { x1: x(p95Ms), x2: x(p95Ms), y1: 1, y2: HEIGHT, class: 'reference' }),
    svg(
      'text',
      { x: x(p95Ms) + (near ? -8 : 8), y: 22, 'text-anchor': near ? 'end' : 'start' },
      `P95 ${vi(p95Ms, 1)} ms`,
    ),
    svg('rect', { x: 0.5, y: 0.5, width: WIDTH - 1, height: HEIGHT - 0.5, class: 'frame' }),
  );
  if (axis) {
    for (let ms = 0; ms <= maximumMs; ms += 50)
      root.append(
        svg('line', { x1: x(ms), x2: x(ms), y1: HEIGHT, y2: HEIGHT + 6, class: 'frame' }),
        svg(
          'text',
          {
            x: x(ms),
            y: HEIGHT + 21,
            'text-anchor': ms === 0 ? 'start' : ms === maximumMs ? 'end' : 'middle',
          },
          ms,
        ),
      );
    root.append(
      svg('text', { x: WIDTH / 2, y: HEIGHT + 42, 'text-anchor': 'middle' }, 'Mili giây'),
    );
  }
  return root;
}
