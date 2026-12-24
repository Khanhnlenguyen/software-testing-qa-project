import { dailyBug, liveStreak, recordDaily, restoreDaily } from '/domain/bug-hunt/daily.mjs';
import {
  chooseVariant,
  findLevel,
  gradeSuite,
  parOf,
  rankFor,
  readExpected,
  readInput,
  restoreProgress,
  runTest,
  starsFor,
  totalStars,
  VERDICT,
} from '/domain/bug-hunt/engine.mjs';
import { LEVELS } from '/domain/bug-hunt/levels.mjs';
import { $, $$, esc, money } from './dom.js';
import { specimen } from './specimen.js';
import { load, save } from './storage.js';

const STORAGE_KEY = 'moc-san-loi-v1';
const DAILY_KEY = 'moc-loi-cua-ngay-v1';
const DAILY_HASH = 'hom-nay';
const VERDICT_TEXT = {
  [VERDICT.pass]: ['✓', 'Khớp đặc tả'],
  [VERDICT.bug]: ['✗', 'Phát hiện lỗi'],
  [VERDICT.wrongOracle]: ['!', 'Bạn đọc nhầm đặc tả'],
};
const TOTAL_VARIANTS = LEVELS.reduce((sum, level) => sum + level.variants.length, 0);

const progress = restoreProgress(load(STORAGE_KEY, {}));
let record = restoreDaily(load(DAILY_KEY, null));
let daily = null;
let mode = 'hunt';
let level = LEVELS[0];
let round = null;

const newRound = () => ({
  variant: daily ? daily.variant : chooseVariant(level, progress.caught),
  tests: [],
  inputs: [],
  done: false,
  values: Object.fromEntries(level.inputs.map((field) => [field.name, field.value])),
});
const persist = () => save(STORAGE_KEY, progress);

const show = (value, unit) =>
  typeof value === 'number' ? `${money(value)}${unit ? ` ${unit}` : ''}` : esc(value);
const showInput = (field, input) => show(input[field.name], field.unit);
const stars = (count) =>
  `<span class="stars" role="img" aria-label="${count} trên 3 sao">${'★'.repeat(count)}${'☆'.repeat(3 - count)}</span>`;

function renderScore() {
  const hunt = totalStars(progress.hunt);
  $('#score').innerHTML = `
    <div><dt>Cấp bậc</dt><dd>${rankFor(hunt)}</dd></div>
    <div><dt>Sao săn lỗi</dt><dd>${hunt}<small>/${LEVELS.length * 3}</small></dd></div>
    <div><dt>Sao thiết kế</dt><dd>${totalStars(progress.design)}<small>/${LEVELS.length * 3}</small></dd></div>`;
}

function dailyEntry() {
  const today = dailyBug(new Date());
  const streak = liveStreak(record, today.day);
  const done = record.last === today.day;
  const text = streak
    ? `Chuỗi ${streak} ngày${done ? '' : ', chơi để giữ'}`
    : 'Ai cũng gặp cùng một lỗi';
  return `<li class="daily"><a href="#${DAILY_HASH}" ${daily ? 'aria-current="true"' : ''}><b aria-hidden="true">✦</b><span>Lỗi của ngày<small>${text}</small></span>${done ? stars(record.stars) : ''}</a></li>`;
}

function renderLevels() {
  const list = LEVELS.map((entry, index) => {
    const active = entry === level && !daily ? 'aria-current="true"' : '';
    return `<li><a href="#${entry.id}" ${active}><b>${index + 1}</b><span>${esc(entry.title)}<small>${esc(entry.technique)}</small></span>${stars(progress[mode][entry.id] ?? 0)}</a></li>`;
  }).join('');
  $('#levels').innerHTML = dailyEntry() + list;
}

function renderCabinet() {
  $('#cabinet-note').textContent = progress.caught.length
    ? `Đã ghim ${progress.caught.length} trên ${TOTAL_VARIANTS} lỗi. Chơi lại một màn để gặp biến thể khác.`
    : `Mỗi lỗi tìm được sẽ được ghim vào đây. Có ${TOTAL_VARIANTS} lỗi đang chờ.`;
  $('#cabinet').innerHTML = LEVELS.flatMap((entry) =>
    entry.variants.map((variant, index) => {
      const id = `${entry.id}/${index}`;
      return progress.caught.includes(id)
        ? `<li class="pinned">${specimen(id)}<strong>${esc(variant.name)}</strong><small>${esc(entry.title)}</small></li>`
        : `<li class="empty"><span aria-hidden="true"></span><small>${esc(entry.title)}</small></li>`;
    }),
  ).join('');
}

function control(field, name, value) {
  const id = `field-${name}`;
  if (field.type === 'choice')
    return `<fieldset class="field"><legend>${esc(field.label)}</legend><div class="segments">${field.options
      .map(
        (option) =>
          `<label><input type="radio" name="${name}" value="${esc(option)}" ${option === value ? 'checked' : ''}><span>${esc(option)}</span></label>`,
      )
      .join('')}</div></fieldset>`;
  const attributes = {
    number: `type="number" inputmode="numeric" step="any" ${field.min === undefined ? '' : `min="${field.min}" max="${field.max}"`}`,
    time: 'type="time"',
    text: 'type="text" maxlength="20" autocomplete="off" spellcheck="false"',
  }[field.type];
  return `<div class="field"><label for="${id}">${esc(field.label)}</label><div class="with-unit"><input id="${id}" name="${name}" ${attributes} value="${esc(value)}">${field.unit ? `<span>${field.unit}</span>` : ''}</div></div>`;
}

const inputControls = () =>
  level.inputs.map((field) => control(field, field.name, round.values[field.name])).join('');

const modeSwitch = () => `<div class="mode" role="group" aria-label="Chế độ chơi">
  <button type="button" data-mode="hunt" aria-pressed="${mode === 'hunt'}">Săn một lỗi</button>
  <button type="button" data-mode="design" aria-pressed="${mode === 'design'}">Thiết kế bộ ca</button>
</div>`;

const levelHead = () => `<header class="level-head">
  <div><p class="technique">${daily ? `Lỗi của ngày số ${daily.day}, ${esc(level.technique.toLowerCase())}` : esc(level.technique)}</p><h2>${esc(level.title)}</h2></div>${daily ? '' : modeSwitch()}</header>
  <div class="spec"><h3>Đặc tả</h3><p>${esc(level.spec)}</p></div>`;

function huntLog() {
  if (!round.tests.length) return '';
  const rows = round.tests.map((test, index) => {
    const [mark, text] = VERDICT_TEXT[test.verdict];
    const hidden = test.verdict === VERDICT.wrongOracle;
    return `<tr class="${test.verdict}"><td>${index + 1}</td>${level.inputs
      .map((field) => `<td>${showInput(field, test.input)}</td>`)
      .join('')}<td>${show(test.expected, level.output.unit)}</td><td>${
      hidden ? '<span class="muted">Đang che</span>' : show(test.actual, level.output.unit)
    }</td><td><b aria-hidden="true">${mark}</b> ${text}</td></tr>`;
  });
  return `<div class="table-wrap" role="region" aria-label="Các ca đã chạy" tabindex="0"><table class="log">
    <thead><tr><th>Ca</th>${level.inputs.map((field) => `<th>${esc(field.label)}</th>`).join('')}<th>Bạn mong đợi</th><th>Chương trình trả về</th><th>Kết luận</th></tr></thead>
    <tbody>${rows.join('')}</tbody></table></div>`;
}

function matrixTable(inputs, matrix, revealAll) {
  const columns = inputs
    .map(
      (input, index) =>
        `<th><span>Ca ${index + 1}</span><small>${level.inputs.map((field) => showInput(field, input)).join(' · ')}</small></th>`,
    )
    .join('');
  const rows = matrix.map(({ name, kills }, index) => {
    const killed = kills.includes(true);
    const label = killed || revealAll ? esc(name) : `Biến thể ${index + 1} vẫn đang lẩn trốn`;
    return `<tr class="${killed ? 'killed' : 'alive'}"><th scope="row">${label}</th>${kills
      .map(
        (kill) =>
          `<td>${kill ? '<b class="kill" title="Phát hiện được">✗</b><span class="sr">Phát hiện được</span>' : '<span class="miss" aria-hidden="true">·</span><span class="sr">Không phát hiện</span>'}</td>`,
      )
      .join('')}</tr>`;
  });
  return `<div class="table-wrap" role="region" aria-label="Ma trận biến thể và ca kiểm thử" tabindex="0"><table class="matrix"><thead><tr><th>Biến thể lỗi</th>${columns}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

const dailyActions = () =>
  `<button type="button" class="primary" data-copy>Chép kết quả để khoe</button><p>Chuỗi hiện tại ${record.streak} ngày, dài nhất ${record.best} ngày. Lỗi mới xuất hiện lúc nửa đêm.</p>`;

async function copyResult(button) {
  const text = `Săn lỗi, lỗi của ngày số ${daily.day}: bắt sau ${round.tests.length} ca ${'★'.repeat(record.stars)}${'☆'.repeat(3 - record.stars)}\n${location.origin}/san-loi#${DAILY_HASH}`;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Đã chép';
  } catch {
    button.textContent = 'Trình duyệt không cho chép';
  }
}

function victory() {
  const id = `${level.id}/${round.variant}`;
  const mine = gradeSuite(
    level,
    round.tests.map((test) => test.input),
  );
  const next = LEVELS[LEVELS.indexOf(level) + 1];
  const count = round.tests.length;
  const misread = round.tests.some((test) => test.verdict === VERDICT.wrongOracle);
  return `<section class="victory">
    <div class="catch">${specimen(id)}<div>${stars(starsFor(level, round.tests))}<h3>${esc(level.variants[round.variant].name)}</h3><p>Bắt được sau ${count} ca. Mốc ba sao của màn này là ${parOf(level)} ca${misread ? ', và bạn mất một sao vì đọc nhầm đặc tả' : ''}.</p></div></div>
    <p class="lesson">${esc(level.lesson)}</p>
    <details><summary>Bộ ca của bạn bắt được ${mine.killed} trên ${mine.total} biến thể. Xem bộ ca mẫu bắt được tất cả</summary>${matrixTable(level.suite, gradeSuite(level, level.suite).matrix, true)}</details>
    <div class="actions">${daily ? dailyActions() : `${next ? `<a class="primary" href="#${next.id}">Màn tiếp theo: ${esc(next.title)}</a>` : ''}<button type="button" class="quiet" data-replay>Săn biến thể khác</button>`}</div>
  </section>`;
}

function renderHunt() {
  const last = round.tests.at(-1);
  const hint =
    last?.verdict === VERDICT.wrongOracle
      ? '<p class="notice" role="alert">Kết quả bạn mong đợi chưa đúng đặc tả, nên ca này không chứng minh được gì. Đọc lại đặc tả rồi thử lại nhé.</p>'
      : '';
  const form = `<form class="bench" id="hunt-form" novalidate>
    <h3>Ca kiểm thử số ${round.tests.length + 1}</h3>
    <div class="fields">${inputControls()}${control({ ...level.output, label: 'Kết quả đúng theo đặc tả' }, 'expected', '')}</div>
    <p class="form-error" id="form-error" role="alert"></p>
    <button class="primary" type="submit">Chạy ca này</button>
  </form>`;
  $('#level').innerHTML =
    levelHead() + (round.done ? '' : form) + hint + huntLog() + (round.done ? victory() : '');
}

function renderDesign() {
  const grade = round.done ? gradeSuite(level, round.inputs) : null;
  const chips = round.inputs
    .map(
      (input, index) =>
        `<li>${level.inputs.map((field) => showInput(field, input)).join(' · ')}<button type="button" data-drop="${index}" aria-label="Bỏ ca ${index + 1}">×</button></li>`,
    )
    .join('');
  const result = grade
    ? `<section class="victory"><div class="grade"><strong>${Math.round(grade.score * 100)}%</strong><div>${stars(grade.stars)}<p>${
        grade.stars
          ? `Bộ ca diệt hết ${grade.total} biến thể bằng ${round.inputs.length} ca. Bộ ca mẫu dùng ${level.suite.length} ca.`
          : `Diệt được ${grade.killed} trên ${grade.total} biến thể. Thêm ca nhắm vào phần đặc tả chưa được chạm tới.`
      }</p></div></div>${matrixTable(round.inputs, grade.matrix, false)}${grade.stars ? `<p class="lesson">${esc(level.lesson)}</p>` : ''}</section>`
    : '';
  $('#level').innerHTML = `${levelHead()}
    <p class="notice">Chọn một bộ đầu vào nhỏ nhất bắt được mọi biến thể lỗi của màn này. Đây là cách kiểm thử đột biến chấm điểm một bộ kiểm thử thật.</p>
    <form class="bench" id="design-form" novalidate><h3>Thêm ca vào bộ</h3><div class="fields">${inputControls()}</div>
      <p class="form-error" id="form-error" role="alert"></p>
      <button class="secondary" type="submit">Thêm ca</button></form>
    <ol class="chips" aria-label="Bộ ca của bạn">${chips || '<li class="none">Chưa có ca nào.</li>'}</ol>
    <button type="button" class="primary" data-grade ${round.inputs.length ? '' : 'disabled'}>Chạy ${round.inputs.length} ca trên ${level.variants.length} biến thể</button>
    ${result}`;
}

const renderLevel = () => (mode === 'hunt' ? renderHunt() : renderDesign());

function renderAll() {
  renderScore();
  renderLevels();
  renderLevel();
  renderCabinet();
}

function readForm(form) {
  const raw = Object.fromEntries(new FormData(form));
  for (const field of level.inputs) round.values[field.name] = raw[field.name] ?? '';
  return raw;
}

const best = (record, value) => {
  record[level.id] = Math.max(record[level.id] ?? 0, value);
};

function submitHunt(form) {
  const raw = readForm(form);
  const test = runTest(level, round.variant, {
    input: readInput(level, raw),
    expected: readExpected(level, raw.expected),
  });
  round.tests.push(test);
  if (test.verdict === VERDICT.bug) {
    round.done = true;
    const id = `${level.id}/${round.variant}`;
    if (!progress.caught.includes(id)) progress.caught.push(id);
    best(progress.hunt, starsFor(level, round.tests));
    persist();
    if (daily) {
      record = recordDaily(record, daily.day, starsFor(level, round.tests));
      save(DAILY_KEY, record);
    }
  }
  renderAll();
  if (round.done) $('.victory').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  else $('#hunt-form').querySelector('input').focus();
}

function submitDesign(form) {
  const input = readInput(level, readForm(form));
  if (round.inputs.some((known) => JSON.stringify(known) === JSON.stringify(input)))
    throw new RangeError('Ca này đã có trong bộ.');
  if (round.inputs.length >= 12) throw new RangeError('Mỗi bộ tối đa 12 ca.');
  round.inputs.push(input);
  round.done = false;
  renderLevel();
}

$('#level').addEventListener('submit', (event) => {
  event.preventDefault();
  try {
    (mode === 'hunt' ? submitHunt : submitDesign)(event.target);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    $('#form-error').textContent = error.message;
  }
});

$('#level').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.mode && button.dataset.mode !== mode) {
    mode = button.dataset.mode;
    round = newRound();
    renderAll();
    $(`[data-mode="${mode}"]`).focus();
  } else if ('copy' in button.dataset) {
    copyResult(button);
  } else if ('replay' in button.dataset) {
    round = newRound();
    renderAll();
  } else if (button.dataset.drop) {
    round.inputs.splice(Number(button.dataset.drop), 1);
    round.done = false;
    renderLevel();
  } else if ('grade' in button.dataset) {
    round.done = true;
    const { stars: earned } = gradeSuite(level, round.inputs);
    if (earned) best(progress.design, earned);
    persist();
    renderAll();
  }
});

$('#reset').addEventListener('click', () => {
  Object.assign(progress, { hunt: {}, design: {}, caught: [] });
  persist();
  round = newRound();
  renderAll();
});

function openFromHash() {
  const name = location.hash.slice(1);
  const target = findLevel(name);
  if (!target && name !== DAILY_HASH && round) return;
  daily = name === DAILY_HASH ? dailyBug(new Date()) : null;
  if (daily) mode = 'hunt';
  level = daily?.level ?? target ?? LEVELS[0];
  round = newRound();
  renderAll();
  const current = $$('#levels a').find((link) => link.hasAttribute('aria-current'));
  current?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
window.addEventListener('hashchange', openFromHash);
openFromHash();
$('main').dataset.ready = '';
