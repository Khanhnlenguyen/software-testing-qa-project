import { foldVietnamese } from '/domain/product-search.mjs';
import {
  bars,
  columns,
  dots,
  element,
  histogram,
  percent,
  setupTooltip,
  table,
  vi,
} from './charts.js';
import { $, $$ } from './dom.js';
import { setupPulse } from './pulse.js';

const LEVELS = ['Unit', 'API', 'E2E'];
const LEVEL_NOTES = {
  Unit: 'Hàm nghiệp vụ, không cần máy chủ',
  API: 'Gửi yêu cầu HTTP thật',
  E2E: 'Thao tác trên trình duyệt thật',
};
const PAGE_SIZE = 40;
const COVERAGE_THRESHOLD = 95;

const count = (list, test) => list.filter(test).length;
const day = (value) => new Date(value).toLocaleDateString('vi-VN');

function renderIntro({
  generatedAt,
  version,
  cases,
  coverage,
  mutation,
  endToEnd,
  library,
  defects,
}) {
  $('#intro').textContent =
    `Mọi con số trên trang này do công cụ kiểm thử ghi lại ngày ${day(generatedAt)} trên phiên bản ${version}, không nhập tay.`;
  const libraryCases = library.functions.reduce((sum, entry) => sum + entry.cases.length, 0);
  const tiles = [
    ['Ca kiểm thử web', vi(cases.length), `${vi(endToEnd.runs)} lượt chạy trình duyệt`],
    ['Độ phủ dòng', percent(coverage.total.lines), `Nhánh ${percent(coverage.total.branches)}`],
    ['Điểm đột biến', percent(mutation.score), `${vi(mutation.killed)} trên ${vi(mutation.total)}`],
    ['Ca dữ liệu C#', vi(libraryCases), 'Chạy trên hai bản thư viện'],
    ['Lỗi đã sửa', vi(defects.length), 'Mỗi lỗi có ca chặn riêng'],
  ];
  $('#tiles').replaceChildren(
    ...tiles.map(([label, value, note]) =>
      element('div', {
        children: [
          element('dt', { text: label }),
          element('dd', { children: [value, element('small', { text: note })] }),
        ],
      }),
    ),
  );
}

function renderPyramid({ cases, endToEnd }) {
  const at = (level) => count(cases, (entry) => entry.level === level);
  const fast = Math.round(((at('Unit') + at('API')) / cases.length) * 100);
  $('#pyramid-note').textContent =
    `${fast}% số ca chạy không cần trình duyệt nên cho kết quả trong vài giây. Ca E2E được lặp lại trên ${endToEnd.projects.length} cấu hình.`;
  bars(
    $('#pyramid'),
    [...LEVELS].reverse().map((level) => ({
      label: level,
      note: LEVEL_NOTES[level],
      value: vi(at(level)),
      segments: [
        { value: at(level), tone: level.toLowerCase(), tip: `${vi(at(level))} ca|Tầng ${level}` },
      ],
    })),
    { axis: 'Số ca' },
  );
}

function renderGrowth({ releases }) {
  const [first, last] = [releases[0], releases.at(-1)];
  $('#growth-note').textContent =
    `Từ ${first.webCases} lên ${last.webCases} ca web, gấp ${vi(last.webCases / first.webCases, 1)} lần phiên bản đầu.`;
  columns(
    $('#growth'),
    releases.map(({ version, date, webCases }) => ({
      label: version,
      // Khoảng trắng rộng 0 cho phép năm xuống dòng trên màn hình hẹp.
      note: date ? day(date).replace(/(?=\d{4}$)/, '\u200b') : 'Hiện tại',
      value: webCases,
      tip: `${vi(webCases)} ca|Phiên bản ${version}`,
    })),
  );
}

function renderHeatmap({ requirements, cases }) {
  const ids = Object.keys(requirements);
  const cell = (id, level) =>
    count(cases, (entry) => entry.requirement === id && entry.level === level);
  const maximum = Math.max(...ids.flatMap((id) => LEVELS.map((level) => cell(id, level))));
  // Thang căn bậc hai để ô 1–5 ca vẫn phân biệt được bên cạnh ô vài chục ca.
  const step = (value) => (value ? Math.ceil(Math.sqrt(value / maximum) * 6) : 0);
  const head = element('thead', {
    children: [
      element('tr', {
        children: ['Yêu cầu', ...LEVELS, 'Tổng'].map((text) =>
          element('th', { text, scope: 'col' }),
        ),
      }),
    ],
  });
  const rows = ids.map((id) => {
    const values = LEVELS.map((level) => cell(id, level));
    return element('tr', {
      children: [
        element('th', {
          scope: 'row',
          children: [element('b', { text: id }), ` ${requirements[id]}`],
        }),
        ...values.map((value, index) =>
          element('td', {
            children: [
              value
                ? element('button', {
                    type: 'button',
                    class: `heat step-${step(value)}`,
                    text: vi(value),
                    'aria-label': `${id}, tầng ${LEVELS[index]}: ${value} ca`,
                    'data-requirement': id,
                    'data-level': LEVELS[index],
                  })
                : element('span', { class: 'heat step-0', text: '–' }),
            ],
          }),
        ),
        element('td', { text: values.reduce((sum, value) => sum + value, 0) }),
      ],
    });
  });
  $('#heatmap').replaceChildren(head, element('tbody', { children: rows }));
}

function renderCoverage({ coverage: { files } }) {
  const partial = files.filter((file) => file.branches < 100);
  $('#coverage-note').textContent = partial.length
    ? `${files.length - partial.length} trên ${files.length} tệp đạt 100%, các tệp còn lại nằm dưới đây. Ngưỡng 95% tính trên cả dự án.`
    : `Cả ${files.length} tệp đạt 100%.`;
  const lowest = Math.min(...partial.map((file) => file.branches), COVERAGE_THRESHOLD);
  dots(
    $('#coverage'),
    partial.map(({ file, branches, lines }) => ({
      label: file,
      value: branches,
      tip: `${percent(branches)} nhánh|${file}, dòng ${percent(lines)}`,
    })),
    {
      from: Math.floor((lowest - 1) / 10) * 10,
      threshold: COVERAGE_THRESHOLD,
      axis: 'Độ phủ nhánh (%), nét đứt là ngưỡng',
    },
  );
  $('#coverage-table').replaceChildren(
    table(
      ['Tệp', 'Dòng', 'Nhánh', 'Hàm'],
      files.map(({ file, lines, branches, functions }) => [
        file,
        percent(lines),
        percent(branches),
        percent(functions),
      ]),
    ),
  );
}

function renderMutation({ mutation }) {
  const alive = mutation.total - mutation.killed;
  $('#mutation-note').textContent =
    `Công cụ cố ý sửa sai mã nguồn ${vi(mutation.total)} lần. Bộ test phát hiện ${vi(mutation.killed)} lần, bỏ sót ${alive}.`;
  const rows = [...mutation.files].sort((a, b) => b.killed + b.survived - (a.killed + a.survived));
  bars(
    $('#mutation'),
    rows.map(({ file, killed, survived }) => ({
      label: file.split('/').at(-1),
      value: percent((killed / (killed + survived)) * 100),
      segments: [
        { value: killed, tone: 'good', tip: `${vi(killed)} đột biến bị phát hiện|${file}` },
        { value: survived, tone: 'alive', tip: `${vi(survived)} đột biến còn sống|${file}` },
      ],
    })),
    { axis: 'Số đột biến', room: 1.3 },
  );
  $('#survivors').replaceChildren(
    table(
      ['Vị trí', 'Mã gốc', 'Bị đổi thành'],
      mutation.files.flatMap(({ file, survivors }) =>
        survivors.map(({ line, code, replacement }) => [`${file}:${line}`, code, replacement]),
      ),
    ),
  );
}

function renderLoad({ load }) {
  const [low, , high] = load.levels;
  $('#load-note').textContent =
    `Tăng từ ${low.users} lên ${high.users} luồng, thông lượng gấp ${vi(high.perSecond / low.perSecond, 1)} lần nhưng P95 cũng gấp ${vi(high.p95Ms / low.p95Ms, 1)} lần. Đo ngày ${day(load.measuredAt)} trên ${load.cpu}, ${vi(low.requests)} yêu cầu mỗi mức, không có lỗi.`;
  const longest = Math.max(...load.levels.map((level) => level.bins.length)) * load.binMs;
  const maximumMs = Math.ceil(longest / 50) * 50;
  $('#load').replaceChildren(
    ...load.levels.map((level, index) =>
      element('figure', {
        children: [
          element('figcaption', {
            children: [
              element('strong', { text: `${level.users} luồng` }),
              `${vi(level.perSecond)} yêu cầu/giây`,
            ],
          }),
          histogram(level, {
            binMs: load.binMs,
            maximumMs,
            axis: index === load.levels.length - 1,
          }),
        ],
      }),
    ),
  );
  $('#load-table').replaceChildren(
    table(
      ['Luồng', 'Yêu cầu', 'Lỗi', 'Trung bình', 'P50', 'P95', 'Lớn nhất', 'Yêu cầu/giây'],
      load.levels.map((level) => [
        vi(level.users),
        vi(level.requests),
        vi(level.failed),
        ...[level.meanMs, level.p50Ms, level.p95Ms, level.maxMs].map((ms) => `${vi(ms, 1)} ms`),
        vi(level.perSecond, 1),
      ]),
    ),
  );
}

function renderLighthouse({ lighthouse }) {
  const { pages, runs, version, measuredAt, target } = lighthouse;
  $('#lighthouse-note').textContent =
    `Trung vị của ${runs} lần chạy Lighthouse ${version} ngày ${day(measuredAt)} trên ${target}. Điểm Hiệu năng dao động theo máy đo.`;
  const HEADERS = ['Hiệu năng', 'Tiếp cận', 'Thực hành tốt', 'SEO', 'LCP', 'TBT', 'CLS'];
  // Thang màu từ 70 tới 100 điểm, giống hình trong notebook.
  const step = (score) => Math.min(6, Math.max(1, Math.ceil((score - 70) / 5)));
  const score = (value) =>
    element('td', {
      children: [element('span', { class: `heat step-${step(value)}`, text: value })],
    });
  const rows = pages.map((page) => {
    const device = page.device === 'mobile' ? 'điện thoại' : 'máy tính';
    return element('tr', {
      children: [
        element('td', { text: `${page.title}, ${device}` }),
        ...[page.performance, page.accessibility, page.bestPractices, page.seo].map(score),
        element('td', { text: `${vi(page.lcpMs / 1000, 1)} giây` }),
        element('td', { text: `${vi(page.tbtMs)} ms` }),
        element('td', { text: vi(page.cls, 3) }),
      ],
    });
  });
  $('#lighthouse').replaceChildren(
    element('table', {
      class: 'scores',
      children: [
        element('thead', {
          children: [
            element('tr', {
              children: ['Trang', ...HEADERS].map((text) => element('th', { text, scope: 'col' })),
            }),
          ],
        }),
        element('tbody', { children: rows }),
      ],
    }),
  );
}

function renderLibrary({ library }, corrected) {
  const all = library.functions.flatMap((entry) => entry.cases);
  const broken = count(all, (entry) => entry.defect);
  $('#library-note').textContent = corrected
    ? `Bản viết lại đúng cả ${all.length} ca, gồm ${broken} ca mà bản gốc trả lời sai.`
    : `Bản gốc trả lời sai ${broken} trên ${all.length} ca, do ${Object.keys(library.defects).length} lỗi khác nhau.`;
  $('#library').replaceChildren(
    ...library.functions.map(({ name, cases }) => {
      const wrong = corrected ? 0 : count(cases, (entry) => entry.defect);
      return element('div', {
        class: 'library-row',
        children: [
          element('span', { class: 'library-name', text: name }),
          element('div', {
            class: 'cells',
            role: 'img',
            'aria-label': `${name}: ${cases.length - wrong} ca đúng, ${wrong} ca sai`,
            children: cases.map(({ id, defect, technique }) => {
              const bad = defect && !corrected;
              return element('span', {
                class: `cell ${bad ? 'bad' : 'good'}`,
                text: bad ? '✗' : '',
                'data-tip': `${id} ${bad ? `sai, ${defect}` : 'đúng'}|${technique}`,
              });
            }),
          }),
          element('span', {
            class: 'library-count',
            text: wrong ? `${wrong} sai` : 'Đúng hết',
          }),
        ],
      });
    }),
  );
}

function renderDefects({ defects }) {
  const byTechnique = new Map();
  for (const defect of defects)
    byTechnique.set(defect.technique, [...(byTechnique.get(defect.technique) ?? []), defect]);
  const rows = [...byTechnique].sort((a, b) => b[1].length - a[1].length);
  $('#defects-note').textContent =
    `${defects.length} lỗi, trong đó ${count(defects, (defect) => defect.found === '1.0' && defect.fixed !== '1.0')} lỗi đã lọt qua toàn bộ ca của phiên bản 1.0. Mỗi lỗi giờ có ít nhất một ca tự động chặn lại.`;
  bars(
    $('#techniques'),
    rows.map(([technique, found]) => ({
      label: technique,
      value: vi(found.length),
      segments: [
        {
          value: found.length,
          tone: 'defect',
          tip: `${found.length} lỗi|${found.map((defect) => defect.id).join(', ')}`,
        },
      ],
    })),
    { axis: 'Số lỗi' },
  );
  $('#defects').replaceChildren(
    ...table(
      ['Mã', 'Mức độ', 'Hiện tượng', 'Ca chặn', 'Sửa ở'],
      defects.map((defect) => [
        defect.id,
        defect.severity,
        defect.title,
        defect.guards.join(', '),
        defect.fixed,
      ]),
    ).childNodes,
  );
}

function setupExplorer({ cases, requirements }) {
  const form = $('#filters');
  const index = cases.map((entry) => ({
    ...entry,
    haystack: foldVietnamese(`${entry.id} ${entry.requirement} ${entry.title}`),
  }));
  let limit = PAGE_SIZE;

  const option = (value, text) => element('option', { value, text });
  form.level.replaceChildren(
    option('', 'Mọi tầng'),
    ...LEVELS.map((level) => option(level, level)),
  );
  form.requirement.replaceChildren(
    option('', 'Mọi yêu cầu'),
    ...Object.keys(requirements).map((id) => option(id, id)),
  );

  function render() {
    const words = foldVietnamese(form.query.value).split(/\s+/).filter(Boolean);
    const found = index.filter(
      (entry) =>
        (!form.level.value || entry.level === form.level.value) &&
        (!form.requirement.value || entry.requirement === form.requirement.value) &&
        words.every((word) => entry.haystack.includes(word)),
    );
    $('#explorer-count').textContent =
      `${vi(found.length)} ca${form.requirement.value ? ` cho yêu cầu: ${requirements[form.requirement.value]}` : ''}`;
    $('#explorer-rows').replaceChildren(
      ...found.slice(0, limit).map((entry) =>
        element('tr', {
          children: [entry.id, entry.level, entry.requirement, entry.title].map((text) =>
            element('td', { text }),
          ),
        }),
      ),
    );
    $('#explorer-more').hidden = found.length <= limit;
  }
  const reset = () => {
    limit = PAGE_SIZE;
    render();
  };
  form.addEventListener('input', reset);
  form.addEventListener('submit', (event) => event.preventDefault());
  $('#explorer-more').addEventListener('click', () => {
    limit += PAGE_SIZE * 2;
    render();
  });
  $('#heatmap').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    form.query.value = '';
    form.level.value = button.dataset.level;
    form.requirement.value = button.dataset.requirement;
    reset();
    $('#explorer').scrollIntoView();
    form.query.focus({ preventScroll: true });
  });
  render();
}

async function initialize() {
  setupTooltip();
  let data;
  try {
    const response = await fetch('/data/quality.json');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    data = await response.json();
  } catch (error) {
    $('#intro').textContent = 'Chưa tải được số liệu. Kiểm tra kết nối rồi tải lại trang.';
    console.warn('[Mộc] Không tải được số liệu chất lượng', error.message);
    return;
  }
  renderIntro(data);
  renderPyramid(data);
  renderGrowth(data);
  renderHeatmap(data);
  renderCoverage(data);
  renderMutation(data);
  renderLoad(data);
  renderLighthouse(data);
  setupPulse();
  renderLibrary(data, false);
  $('#library-table').replaceChildren(
    table(
      ['Mã', 'Hiện tượng', 'Hàm'],
      Object.entries(data.library.defects).map(([id, text]) => [
        id,
        text,
        data.library.functions.find((entry) => entry.cases.some((x) => x.defect === id)).name,
      ]),
    ),
  );
  for (const button of $$('[data-library]'))
    button.addEventListener('click', () => {
      for (const other of $$('[data-library]'))
        other.setAttribute('aria-pressed', String(other === button));
      renderLibrary(data, button.dataset.library === 'corrected');
    });
  renderDefects(data);
  setupExplorer(data);
  $('main').dataset.ready = '';
}
initialize();
