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

/**
 * Thanh ngang. Mỗi dòng: { label, note, value, segments: [{ value, tone, tip }] }.
 * Mọi thanh cùng bắt đầu từ 0 và dùng chung một thang.
 */
export function bars(container, rows) {
  const maximum = Math.max(
    ...rows.map((row) => row.segments.reduce((sum, segment) => sum + segment.value, 0)),
  );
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
                  mark(`bar ${tone}`, tip, `--size:${value / maximum}`),
                ),
              element('span', { class: 'bar-value', text: row.value }),
            ],
          }),
        ],
      }),
    ),
  );
}

export function columns(container, items) {
  const maximum = Math.max(...items.map((item) => item.value));
  container.replaceChildren(
    ...items.map(({ label, note, value, tip }) =>
      element('div', {
        class: 'column',
        children: [
          element('span', { class: 'column-value', text: vi(value) }),
          mark('column-bar', tip, `--size:${value / maximum}`),
          element('span', {
            class: 'column-label',
            children: [label, element('small', { text: note })],
          }),
        ],
      }),
    ),
  );
}

/** Biểu đồ điểm trên trục từ `from` đến 100, có đường ngưỡng. */
export function dots(container, rows, { from, threshold }) {
  const place = (value) => ((value - from) / (100 - from)) * 100;
  container.style.setProperty('--threshold', `${place(threshold)}%`);
  container.replaceChildren(
    ...rows.map(({ label, value, tip }) =>
      element('div', {
        class: 'dot-row',
        children: [
          element('span', { class: 'dot-label', text: label }),
          element('div', {
            class: 'dot-track',
            children: [mark('dot', tip, `left:${place(value)}%`)],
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
            element('span', { text: `${from}%`, style: 'left:0' }),
            element('span', { text: `Ngưỡng ${threshold}%`, style: `left:${place(threshold)}%` }),
          ],
        }),
        element('span'),
      ],
    }),
  );
}

const WIDTH = 1000;
const HEIGHT = 118;
const PLOT = { left: 0, right: 10, top: 24 };

/** Phân bố độ trễ của một mức tải. Các mức dùng chung trục hoành để so được với nhau. */
export function histogram({ bins, p95Ms, users }, { binMs, maximumMs, axis }) {
  const height = HEIGHT + (axis ? 24 : 4);
  const inner = WIDTH - PLOT.left - PLOT.right;
  const x = (ms) => PLOT.left + (ms / maximumMs) * inner;
  const peak = Math.max(...bins);
  const total = bins.reduce((sum, count) => sum + count, 0);
  const y = (count) => HEIGHT - (count / peak) * (HEIGHT - PLOT.top);
  const root = svg('svg', {
    viewBox: `0 0 ${WIDTH} ${height}`,
    role: 'img',
    'aria-label': `Phân bố thời gian phản hồi ở ${users} luồng, P95 là ${vi(p95Ms, 1)} mili giây`,
  });
  root.append(svg('line', { x1: 0, x2: WIDTH, y1: HEIGHT, y2: HEIGHT, class: 'axis' }));
  bins.forEach((count, index) => {
    const left = x(index * binMs);
    const width = x((index + 1) * binMs) - left;
    if (count)
      root.append(
        svg('rect', {
          x: left + 1,
          y: y(count),
          width: width - 2,
          height: HEIGHT - y(count),
          rx: 2,
          class: 'bin',
        }),
      );
    const target = svg('rect', { x: left, y: 0, width, height: HEIGHT, class: 'hit' });
    target.dataset.tip = `${vi(count)} yêu cầu (${percent((count / total) * 100)})|${index * binMs}–${(index + 1) * binMs} ms`;
    root.append(target);
  });
  const near = p95Ms / maximumMs > 0.8;
  root.append(
    svg('line', { x1: x(p95Ms), x2: x(p95Ms), y1: 6, y2: HEIGHT, class: 'reference' }),
    svg(
      'text',
      {
        x: x(p95Ms) + (near ? -8 : 8),
        y: 18,
        'text-anchor': near ? 'end' : 'start',
        class: 'strong',
      },
      `P95 ${vi(p95Ms, 1)} ms`,
    ),
  );
  if (axis)
    for (let ms = 0; ms <= maximumMs; ms += 50)
      root.append(
        svg(
          'text',
          { x: x(ms), y: HEIGHT + 20, 'text-anchor': ms === 0 ? 'start' : 'middle' },
          `${ms} ms`,
        ),
      );
  return root;
}
