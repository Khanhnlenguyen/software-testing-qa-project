/**
 * Gom số liệu thật của mọi tầng kiểm thử thành dữ liệu cho trang /chat-luong và /lab.
 *   node scripts/generate-quality-data.mjs           ghi public/data/*.json
 *   node scripts/generate-quality-data.mjs --check   báo lỗi nếu số liệu lệch với tài liệu
 * Cần chạy trước: npm run test:coverage, npm run docs:catalog và npm run test:mutation.
 */
import fs from 'node:fs';

const here = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => fs.readFileSync(here(path), 'utf8').replace(/^\uFEFF/, '');
const readJson = (path) => {
  if (!fs.existsSync(here(path))) throw new Error(`Thiếu ${path}. Hãy chạy đủ các bước đo trước.`);
  return JSON.parse(read(path));
};
const round = (value, digits = 1) => Number(value.toFixed(digits));

/** Đọc CSV có dấu nháy kép; hai tệp nguồn đều do dự án tự sinh. */
function parseCsv(text) {
  const [header, ...rows] = text
    .trim()
    .split('\n')
    .map((line) =>
      [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(
        ([, quoted, plain]) => quoted?.replaceAll('""', '"') ?? plain,
      ),
    );
  return rows.map((cells) => Object.fromEntries(header.map((name, index) => [name, cells[index]])));
}

function readCases() {
  return parseCsv(read('../docs/test-catalog.csv')).map((row) => ({
    id: row['Mã ca'],
    requirement: row['Yêu cầu'],
    level: row['Tầng'],
    title: row['Mô tả'],
  }));
}

function readLibrary(descriptions) {
  const folder = '../unit-tests/MethodLibrary.Tests/Data';
  const functions = fs
    .readdirSync(here(folder))
    .sort()
    .map((file) => ({
      name: file.replace('.csv', ''),
      cases: read(`${folder}/${file}`)
        .trim()
        .split('\n')
        .slice(1)
        .map((line) => line.split(','))
        .map((cells) => ({ id: cells[0], defect: cells.at(-2), technique: cells.at(-1) })),
    }));
  return { functions, defects: descriptions };
}

/** Phần có thể đối chiếu bất cứ lúc nào mà không cần chạy lại các công cụ đo. */
function fromDocuments() {
  const { releases, defects, library } = readJson('../docs/defects.json');
  const { version } = readJson('package.json');
  const cases = readCases();
  const known = new Set(cases.map((entry) => entry.id));
  const functions = readLibrary(library);
  for (const entry of functions.functions) for (const { id } of entry.cases) known.add(id);
  for (const defect of defects)
    for (const guard of defect.guards)
      if (!known.has(guard)) throw new Error(`${defect.id} trỏ tới ca ${guard} không tồn tại`);
  return {
    version: version.replace(/\.0$/, ''),
    requirements: readJson('../docs/requirements.json'),
    cases,
    releases: [...releases, { version: version.replace(/\.0$/, ''), webCases: cases.length }],
    defects,
    library: functions,
  };
}

function coverage() {
  const summary = readJson('coverage/coverage-summary.json');
  const pick = ({ lines, branches, functions }) => ({
    lines: lines.pct,
    branches: branches.pct,
    functions: functions.pct,
  });
  return {
    total: pick(summary.total),
    files: Object.entries(summary)
      .filter(([file]) => file !== 'total')
      .map(([file, entry]) => ({
        file: file.replaceAll('\\', '/').split('/src/')[1],
        ...pick(entry),
      }))
      .sort((a, b) => a.branches - b.branches || a.file.localeCompare(b.file)),
  };
}

function mutation() {
  const files = Object.entries(readJson('reports/mutation.json').files).map(
    ([file, { source, mutants }]) => {
      const lines = source.split('\n');
      const alive = mutants.filter(({ status }) => ['Survived', 'NoCoverage'].includes(status));
      return {
        file: file.replace('src/', ''),
        killed: mutants.filter(({ status }) => ['Killed', 'Timeout'].includes(status)).length,
        survived: alive.length,
        survivors: alive.map(({ mutatorName, replacement, location: { start } }) => ({
          line: start.line,
          code: lines[start.line - 1].trim(),
          mutator: mutatorName,
          replacement: replacement.slice(0, 80),
        })),
      };
    },
  );
  const killed = files.reduce((sum, file) => sum + file.killed, 0);
  const total = files.reduce((sum, file) => sum + file.killed + file.survived, 0);
  return { killed, total, score: round((killed / total) * 100, 2), files };
}

const BIN_MS = 5;
function load() {
  const series = readJson('results/load/load-series.json');
  const levels = series.summary.map((summary) => {
    const samples = series.runs
      .filter((run) => run.users === summary.users)
      .flatMap((run) => run.samples.map((sample) => sample.ms))
      .sort((a, b) => a - b);
    const bins = [];
    for (const ms of samples) {
      const index = Math.floor(ms / BIN_MS);
      bins[index] = (bins[index] ?? 0) + 1;
    }
    return {
      users: summary.users,
      requests: summary.total,
      failed: summary.failed,
      meanMs: round(summary.averageMeanMs),
      p50Ms: round(samples[Math.ceil(samples.length * 0.5) - 1]),
      p95Ms: round(summary.pooledP95Ms),
      maxMs: round(samples.at(-1)),
      perSecond: round(summary.aggregateRequestsPerSecond),
      bins: Array.from(bins, (count) => count ?? 0),
    };
  });
  const { cpu, platform } = series.environment;
  return { measuredAt: series.startedAt.slice(0, 10), binMs: BIN_MS, cpu, platform, levels };
}

function endToEnd() {
  const { stats, suites, config } = readJson('reports/e2e.json');
  const runs = {};
  const visit = (suite) => {
    (suite.suites ?? []).forEach(visit);
    for (const spec of suite.specs ?? [])
      for (const { projectName, status } of spec.tests)
        if (status === 'expected') runs[projectName] = (runs[projectName] ?? 0) + 1;
  };
  suites.forEach(visit);
  return {
    runs: stats.expected,
    failed: stats.unexpected + stats.flaky,
    projects: config.projects.map(({ name }) => ({ name, runs: runs[name] ?? 0 })),
  };
}

const output = here('public/data/quality.json');
const documents = fromDocuments();

if (process.argv.includes('--check')) {
  const current = JSON.parse(fs.readFileSync(output, 'utf8'));
  const stale = Object.keys(documents).filter(
    (key) => JSON.stringify(current[key]) !== JSON.stringify(documents[key]),
  );
  if (stale.length) console.error(`Số liệu trên trang Chất lượng đã cũ: ${stale.join(', ')}`);
  process.exit(stale.length ? 1 : 0);
}

const quality = {
  generatedAt: new Date().toISOString(),
  ...documents,
  coverage: coverage(),
  mutation: mutation(),
  endToEnd: endToEnd(),
  load: load(),
  lighthouse: readJson('results/lighthouse/summary.json'),
};
fs.mkdirSync(here('public/data/'), { recursive: true });
fs.writeFileSync(output, `${JSON.stringify(quality)}\n`);

const runs = fs
  .readdirSync(here('results/load/'))
  .filter((name) => /^load-\d+-\d+\.json$/.test(name))
  .map((name) => ({ ...readJson(`results/load/${name}`), samples: undefined }));
fs.writeFileSync(here('public/data/load-results.json'), `${JSON.stringify(runs)}\n`);
console.log(
  `Đã ghi số liệu của ${quality.cases.length} ca kiểm thử và ${runs.length} lượt đo tải.`,
);
