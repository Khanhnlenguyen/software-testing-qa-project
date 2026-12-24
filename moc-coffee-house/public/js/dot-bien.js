import { $, $$, esc } from './dom.js';
import { highlight } from './highlight.js';
import { createLab } from './mutation-lab.js';

const KINDS = {
  ArithmeticOperator: 'Phép tính',
  ArrayDeclaration: 'Mảng',
  ArrowFunction: 'Thân hàm',
  AssignmentOperator: 'Phép gán',
  BlockStatement: 'Bỏ khối lệnh',
  BooleanLiteral: 'Đúng sai',
  ConditionalExpression: 'Điều kiện',
  EqualityOperator: 'So sánh',
  LogicalOperator: 'Phép logic',
  MethodExpression: 'Phương thức',
  ObjectLiteral: 'Đối tượng',
  OptionalChaining: 'Truy cập an toàn',
  Regex: 'Biểu thức chính quy',
  StringLiteral: 'Chuỗi',
  UnaryOperator: 'Dấu',
  UpdateOperator: 'Tăng giảm',
};
/** Vài chỗ đáng thử trước, tìm theo nội dung nên không phụ thuộc số dòng. */
const PICKS = [
  ['Miễn phí giao hàng từ 200.000 đ', 'subtotal >= RULES.freeShippingFrom', '>'],
  ['Trần giảm giá 30.000 đ', 'Math.min(Math.round', 'Math.max'],
  ['Phút cuối của giờ vàng', 'minutes < until', '<='],
  ['Giới hạn 10 ly', 'item.qty > RULES.maxQty', '>='],
];
const count = new Intl.NumberFormat('vi-VN');
const percent = new Intl.NumberFormat('vi-VN', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const milliseconds = (value) =>
  value < 1000
    ? `${Math.max(1, Math.round(value))} ms`
    : `${count.format(Math.round(value / 100) / 10)} giây`;

const results = new Map();
let data = null;
let lab = null;
let file = null;
let openLine = null;
let planted = null;
let busy = false;
let stopping = false;

const allMutants = () => data.files.flatMap((entry) => entry.mutants);
const stateOf = (mutants) => {
  const known = mutants.map(({ id }) => results.get(id)).filter((state) => state !== undefined);
  if (!known.length) return '';
  if (known.includes(false)) return 'alive';
  return known.length === mutants.length ? 'killed' : 'part';
};

/** Đoạn mã bị thay, cắt gọn khi trải dài nhiều dòng. */
function original({ from, to }, lines) {
  if (from[0] === to[0]) return lines[from[0]].slice(from[1], to[1]);
  return `${lines[from[0]].slice(from[1])} … (${to[0] - from[0] + 1} dòng)`;
}

const pieces = (text) => text.match(/\w+|\s+|[^\w\s]+/g) ?? [];

/** So sánh theo từ và toán tử, để `>=` đổi thành `>` hiện trọn cả hai toán tử. */
function difference(mutant, lines) {
  const before = pieces(original(mutant, lines));
  const after = pieces(mutant.replacement.replace(/\s+/g, ' '));
  const shortest = Math.min(before.length, after.length);
  let head = 0;
  while (head < shortest && before[head] === after[head]) head++;
  let tail = 0;
  while (tail < shortest - head && before.at(-1 - tail) === after.at(-1 - tail)) tail++;
  const middle = (list) => esc(list.slice(head, list.length - tail).join(''));
  const removed = middle(before);
  const added = middle(after);
  return `${esc(before.slice(0, head).join(''))}${removed && `<del>${removed}</del>`}${added && `<ins>${added}</ins>`}${esc(before.slice(before.length - tail).join(''))}`;
}

function renderFiles() {
  $('#files').innerHTML = data.files
    .map((entry) => {
      const done = entry.mutants.filter(({ id }) => results.has(id)).length;
      return `<button type="button" data-file="${entry.name}" aria-pressed="${entry === file}"><b>${esc(entry.title)}</b><small>${done ? `${done}/` : ''}${entry.mutants.length} đột biến</small></button>`;
    })
    .join('');
}

function mutantList(mutants) {
  const lines = file.source.split('\n');
  return `<ul class="mutants">${mutants
    .map((mutant) => {
      const state = results.get(mutant.id);
      const mark = state === undefined ? '' : state ? 'killed' : 'alive';
      const label = { killed: 'Bị phát hiện', alive: 'Sống sót', '': '' }[mark];
      return `<li><button type="button" data-mutant="${mutant.id}" class="${mark}" aria-pressed="${planted === mutant.id}"><span class="kind">${KINDS[mutant.mutator] ?? mutant.mutator}</span><code>${difference(mutant, lines)}</code><span class="fate">${label}</span></button></li>`;
    })
    .join('')}</ul>`;
}

function renderCode() {
  const byLine = Map.groupBy
    ? Map.groupBy(file.mutants, ({ from }) => from[0])
    : file.mutants.reduce(
        (map, mutant) => map.set(mutant.from[0], [...(map.get(mutant.from[0]) ?? []), mutant]),
        new Map(),
      );
  $('#code').innerHTML = highlight(file.source.trimEnd())
    .map((html, line) => {
      const mutants = byLine.get(line);
      if (!mutants) return `<li><span class="gutter"></span><code>${html || ' '}</code></li>`;
      const open = openLine === line;
      return `<li class="has ${stateOf(mutants)} ${open ? 'open' : ''}" data-line="${line}"><button type="button" class="gutter" data-open="${line}" aria-expanded="${open}" aria-label="Dòng ${line + 1}, ${mutants.length} đột biến">${mutants.length}</button><code>${html}</code>${open ? mutantList(mutants) : ''}</li>`;
    })
    .join('');
}

function renderDots() {
  const groups = [];
  lab.tests.forEach(({ suite, title }, index) => {
    if (groups.at(-1)?.suite !== suite) groups.push({ suite, dots: [] });
    groups.at(-1).dots.push(`<i data-test="${index}" title="${esc(title)}"></i>`);
  });
  $('#dots').innerHTML = groups
    .map(
      ({ suite, dots }) =>
        `<div><h3>${esc(suite || 'Ca riêng lẻ')}</h3><p>${dots.join('')}</p></div>`,
    )
    .join('');
}

const dots = () => $$('#dots i');
const status = (text) => ($('#status').textContent = text);

function setBusy(value) {
  busy = value;
  $('#baseline').disabled = value;
}

async function runBaseline() {
  setBusy(true);
  planted = null;
  $('#outcome').innerHTML = '';
  const nodes = dots();
  for (const node of nodes) node.className = '';
  let total = 0;
  const { failed } = await lab.baseline(({ index, message, ms }) => {
    total += ms;
    nodes[index].className = message === null ? 'pass' : 'fail';
    nodes[index].style.setProperty('--turn', index);
  });
  status(
    failed
      ? `${failed} ca trượt trên mã gốc.`
      : `${lab.tests.length} ca đạt trên mã gốc trong ${milliseconds(total)}. Bấm số ở lề trái để chọn chỗ cấy lỗi.`,
  );
  $('#sweep').disabled = false;
  setBusy(false);
}

function showOutcome(mutant, result) {
  const failing = new Map(result.failures.map(({ index, message }) => [index, message]));
  dots().forEach((node, index) => {
    node.className = failing.has(index) ? 'fail' : 'pass';
  });
  const reason = data.equivalents[mutant.id];
  if (!result.killed)
    return ($('#outcome').innerHTML = `<h3 class="alive">Sống sót</h3>
      <p>${result.ran} ca đi qua chỗ này và tất cả vẫn đạt.</p>
      <p>${reason ? `Đây là đột biến tương đương: ${esc(reason)}` : 'Bộ kiểm thử còn thiếu một ca nhắm vào đây.'}</p>`);
  if (result.timeout || result.crash)
    return ($('#outcome').innerHTML = `<h3 class="killed">Bị phát hiện</h3>
      <p>${result.timeout ? 'Chương trình chạy mãi không dừng nên bị ngắt.' : 'Chương trình không khởi động được.'}</p>`);
  const shown = [...failing].slice(0, 4);
  const more = failing.size - shown.length;
  $('#outcome').innerHTML = `<h3 class="killed">Bị phát hiện</h3>
    <p>${failing.size} trên ${result.ran} ca đi qua chỗ này chuyển đỏ.</p>
    <ul>${shown
      .map(
        ([index, message]) =>
          `<li><strong>${esc(lab.tests[index].title)}</strong><span>${esc(message)}</span></li>`,
      )
      .join('')}</ul>${more > 0 ? `<p>Và ${more} ca khác.</p>` : ''}`;
}

async function plant(id) {
  if (busy) return;
  setBusy(true);
  const mutant = file.mutants.find((entry) => entry.id === id);
  planted = id;
  const result = await lab.tryMutant(id, { all: true });
  results.set(id, result.killed);
  showOutcome(mutant, result);
  renderCode();
  renderFiles();
  $(`[data-mutant="${id}"]`)?.focus({ preventScroll: true });
  setBusy(false);
}

function select(name, line = null) {
  file = data.files.find((entry) => entry.name === name);
  openLine = line;
  renderFiles();
  renderCode();
}

/** Đối chiếu từng tệp với kết quả Stryker đã ghi khi chạy trên Node. */
function compare(reference) {
  return data.files.map((entry) => {
    const killed = entry.mutants.filter(({ id }) => results.get(id)).length;
    const recorded = reference.find(({ file: name }) => name === entry.name);
    return { title: entry.title, total: entry.mutants.length, killed, recorded: recorded?.killed };
  });
}

async function renderVerdict(elapsed) {
  const mutants = allMutants();
  const survivors = mutants.filter(({ id }) => results.get(id) === false);
  const killed = mutants.length - survivors.length;
  const reference = await fetch('/data/quality.json')
    .then((response) => response.json())
    .then(({ mutation }) => mutation.files)
    .catch(() => []);
  const rows = compare(reference);
  const same = rows.every((row) => row.killed === row.recorded);
  const equivalent = survivors.every(({ id }) => data.equivalents[id]);
  $('#verdict').hidden = false;
  $('#verdict').innerHTML = `
    <div><p class="score">${percent.format(killed / mutants.length)}</p>
      <p>Trình duyệt của bạn vừa bắt được ${count.format(killed)} trên ${count.format(mutants.length)} đột biến trong ${milliseconds(elapsed)}.</p>
      <p>${same ? 'Từng tệp khớp với kết quả Stryker ghi được trên Node.' : 'Có tệp lệch với kết quả Stryker ghi trên Node, xem bảng bên cạnh.'}
      ${survivors.length ? (equivalent ? `${survivors.length} đột biến sống sót đều tương đương với mã gốc: đổi xong chương trình vẫn cho cùng kết quả.` : 'Trong số sống sót có chỗ bộ kiểm thử chưa phủ tới.') : ''}</p></div>
    <div class="table-wrap" role="region" aria-label="Đối chiếu với Stryker" tabindex="0"><table>
      <thead><tr><th>Tệp</th><th>Đột biến</th><th>Bắt được tại đây</th><th>Stryker trên Node</th></tr></thead>
      <tbody>${rows.map((row) => `<tr><th scope="row">${esc(row.title)}</th><td>${row.total}</td><td>${row.killed}</td><td>${row.recorded ?? 'Không có'}</td></tr>`).join('')}</tbody></table></div>
    ${
      survivors.length
        ? `<p class="survivors">Xem chỗ sống sót: ${onePerLine(survivors)
            .map(({ id }) => `<button type="button" data-goto="${id}">${describe(id)}</button>`)
            .join('')}</p>`
        : ''
    }`;
}

const onePerLine = (mutants) =>
  mutants.filter(
    ({ id }, index) => mutants.findIndex((other) => describe(other.id) === describe(id)) === index,
  );
const home = (id) => data.files.find((entry) => entry.mutants.some((mutant) => mutant.id === id));
function describe(id) {
  const entry = home(id);
  const mutant = entry.mutants.find((candidate) => candidate.id === id);
  return `${esc(entry.title)}, dòng ${mutant.from[0] + 1}`;
}

/** Vẽ tối đa một lần mỗi khung hình dù kết quả về dồn dập. */
function painter(paint) {
  let pending = false;
  return () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      if (busy) paint();
    });
  };
}

async function sweep() {
  if (busy) {
    stopping = true;
    return;
  }
  setBusy(true);
  stopping = false;
  openLine = null;
  planted = null;
  results.clear();
  $('#verdict').hidden = true;
  $('#outcome').innerHTML = '';
  $('#sweep').textContent = 'Dừng lại';
  $('#progress').hidden = false;
  const kills = new Uint16Array(lab.tests.length);
  const nodes = dots();
  const mutants = allMutants();
  const begin = performance.now();
  let done = 0;
  const paint = painter(() => {
    $('#progress span').style.width = `${(done / mutants.length) * 100}%`;
    const killed = [...results.values()].filter(Boolean).length;
    status(`Đã thử ${done} trên ${mutants.length} đột biến, bắt được ${killed}.`);
    const most = Math.max(...kills, 1);
    nodes.forEach((node, index) => {
      node.className = kills[index] ? 'catcher' : '';
      node.style.setProperty('--share', Math.sqrt(kills[index] / most));
    });
    for (const line of $$('#code .has')) {
      const own = file.mutants.filter(({ from }) => from[0] === Number(line.dataset.line));
      line.className = `has ${stateOf(own)}`;
    }
    renderFiles();
  });
  for (const { id } of mutants) {
    if (stopping) break;
    const { killed, failures } = await lab.tryMutant(id);
    results.set(id, killed);
    for (const { index } of failures) kills[index]++;
    done++;
    paint();
  }
  const elapsed = performance.now() - begin;
  $('#progress').hidden = true;
  $('#sweep').textContent = `Cấy tất cả ${mutants.length} đột biến`;
  setBusy(false);
  renderCode();
  renderFiles();
  $('#suite-note').textContent =
    'Chấm càng đậm là ca bắt được đột biến đầu tiên càng nhiều lần trong lượt vừa rồi.';
  if (stopping) return status(`Đã dừng sau ${done} đột biến.`);
  status(`Xong ${mutants.length} đột biến.`);
  await renderVerdict(elapsed);
}

function openMutant(id) {
  const entry = home(id);
  select(entry.name, entry.mutants.find((mutant) => mutant.id === id).from[0]);
  $('#code .open').scrollIntoView({ block: 'center' });
  plant(id);
}

function renderPicks() {
  const found = PICKS.map(([label, fragment, change]) => {
    for (const entry of data.files) {
      const lines = entry.source.split('\n');
      const mutant = entry.mutants.find(
        (candidate) =>
          lines[candidate.from[0]].includes(fragment) &&
          candidate.replacement.includes(change) &&
          ['EqualityOperator', 'MethodExpression'].includes(candidate.mutator),
      );
      if (mutant) return `<button type="button" data-goto="${mutant.id}">${label}</button>`;
    }
    return '';
  });
  $('#picks').innerHTML = `<p>Thử nhanh</p>${found.join('')}`;
}

$('#code').addEventListener('click', ({ target }) => {
  const opener = target.closest('[data-open]');
  if (opener) {
    const line = Number(opener.dataset.open);
    openLine = openLine === line ? null : line;
    renderCode();
    $(`[data-open="${line}"]`).focus({ preventScroll: true });
  }
  const mutant = target.closest('[data-mutant]');
  if (mutant) plant(mutant.dataset.mutant);
});
$('#files').addEventListener('click', ({ target }) => {
  const button = target.closest('[data-file]');
  if (!button) return;
  select(button.dataset.file);
  $(`[data-file="${button.dataset.file}"]`).focus();
});
document.addEventListener('click', ({ target }) => {
  const jump = target.closest('[data-goto]');
  if (jump && !busy) openMutant(jump.dataset.goto);
});
$('#baseline').addEventListener('click', runBaseline);
$('#sweep').addEventListener('click', sweep);

try {
  [data, lab] = await Promise.all([
    fetch('/data/mutation-lab.json').then((response) => response.json()),
    createLab(),
  ]);
  $('#sweep').textContent = `Cấy tất cả ${allMutants().length} đột biến`;
  renderPicks();
  select(data.files[0].name);
  renderDots();
  await runBaseline();
  $('main').dataset.ready = '';
} catch (error) {
  console.error('[Mộc] Không mở được phòng đột biến', error);
  status('Chưa nạp được bộ kiểm thử. Kiểm tra kết nối rồi tải lại trang.');
}
