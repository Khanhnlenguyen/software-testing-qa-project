/**
 * Chạy bộ kiểm thử rồi sinh docs/test-catalog.csv và docs/traceability.md từ kết quả thật.
 * Tiêu đề ca kiểm thử theo mẫu "ID [RQxx] Mô tả" nên tài liệu không bao giờ lệch khỏi mã.
 *   node scripts/generate-test-catalog.mjs            chạy test rồi ghi tài liệu
 *   node scripts/generate-test-catalog.mjs --check    chỉ báo lỗi nếu tài liệu đã cũ
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const docs = new URL('../../docs/', import.meta.url);
const requirements = JSON.parse(fs.readFileSync(new URL('requirements.json', docs), 'utf8'));
const TITLE = /^([A-Z]+\d+) \[(RQ\d+)\] (.+)$/;

const run = (command, args, options = {}) =>
  spawnSync(command, args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, ...options });
const testFiles = (dir) =>
  fs
    .readdirSync(new URL(`../tests/${dir}/`, import.meta.url), { recursive: true })
    .map((name) => name.replaceAll('\\', '/'))
    .filter((name) => name.endsWith('.test.mjs'))
    .map((name) => `tests/${dir}/${name}`);

const cases = [];
function add(title, level, file, passed) {
  const match = TITLE.exec(title);
  if (!match) throw new Error(`Tiêu đề không theo mẫu "ID [RQxx] Mô tả": ${title}`);
  const [, id, requirement, description] = match;
  if (!requirements[requirement]) throw new Error(`${id} trỏ tới ${requirement} chưa khai báo`);
  if (cases.some((entry) => entry.id === id)) throw new Error(`Trùng mã ca kiểm thử ${id}`);
  cases.push({ id, requirement, level, description, file, passed });
}

const decode = (text) =>
  text
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&');
/** Bộ xuất JUnit của Node.js mã hóa tiêu đề hai lần. */
const unescape = (text) => decode(decode(text));

for (const [dir, level] of [
  ['unit', 'Unit'],
  ['api', 'API'],
])
  for (const file of testFiles(dir)) {
    const { stdout } = run(process.execPath, ['--test', '--test-reporter=junit', file]);
    for (const [, name, selfClosing] of stdout.matchAll(/<testcase name="([^"]*)"[^>]*?(\/?)>/g))
      add(unescape(name), level, file, selfClosing === '/');
  }

const e2e = run('npx', ['playwright', 'test', '--reporter=json'], {
  shell: process.platform === 'win32',
});
fs.mkdirSync(new URL('../reports/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../reports/e2e.json', import.meta.url), e2e.stdout);
const visit = (suite, file) => {
  for (const child of suite.suites ?? []) visit(child, file);
  for (const spec of suite.specs ?? []) {
    if (cases.some((entry) => entry.description && spec.title.startsWith(`${entry.id} `))) {
      const known = cases.find((entry) => spec.title.startsWith(`${entry.id} `));
      known.passed &&= spec.ok;
    } else add(spec.title, 'E2E', `tests/e2e/${file}`, spec.ok);
  }
};
for (const suite of JSON.parse(e2e.stdout).suites) visit(suite, suite.file);

cases.sort((a, b) => a.requirement.localeCompare(b.requirement) || a.id.localeCompare(b.id));
const quote = (value) => `"${String(value).replaceAll('"', '""')}"`;
const csv = [
  'Mã ca,Yêu cầu,Tầng,Mô tả,Tệp',
  ...cases.map((entry) =>
    [entry.id, entry.requirement, entry.level, entry.description, entry.file].map(quote).join(','),
  ),
  '',
].join('\n');

const levels = ['Unit', 'API', 'E2E'];
const row = (cells) => `| ${cells.join(' | ')} |`;
const coverage = Object.entries(requirements).map(([id, text]) => {
  const own = cases.filter((entry) => entry.requirement === id);
  if (!own.length) throw new Error(`${id} chưa có ca kiểm thử nào`);
  const at = (level) => own.filter((entry) => entry.level === level).map((entry) => entry.id);
  return { id, text, own, at };
});
const markdown = [
  '# Ma trận truy vết yêu cầu',
  '',
  '> Tệp này do `npm run docs:catalog` sinh ra từ kết quả chạy thật. Không sửa tay.',
  '',
  `Tổng cộng **${cases.length} ca** phủ **${coverage.length} yêu cầu**. Danh sách chi tiết nằm trong [test-catalog.csv](test-catalog.csv).`,
  '',
  row(['Yêu cầu', 'Nội dung', ...levels, 'Tổng']),
  row(['---', '---', ':---:', ':---:', ':---:', ':---:']),
  ...coverage.map(({ id, text, own, at }) =>
    row([id, text, ...levels.map((level) => at(level).length || '–'), own.length]),
  ),
  row([
    '**Tổng**',
    '',
    ...levels.map((level) => `**${cases.filter((entry) => entry.level === level).length}**`),
    `**${cases.length}**`,
  ]),
  '',
  '## Ca kiểm thử theo yêu cầu',
  '',
  ...coverage.flatMap(({ id, text, own }) => [
    `### ${id}. ${text}`,
    '',
    ...own.map(
      (entry) => `- \`${entry.id}\` ${entry.level}: ${entry.description.replaceAll('<', '\\<')}`,
    ),
    '',
  ]),
].join('\n');

const failed = cases.filter((entry) => !entry.passed);
if (failed.length) {
  console.error(`Không ghi tài liệu vì có ca lỗi: ${failed.map((entry) => entry.id).join(', ')}`);
  process.exit(1);
}
const outputs = [
  [new URL('test-catalog.csv', docs), `\uFEFF${csv}`],
  [new URL('traceability.md', docs), markdown],
];
if (process.argv.includes('--check')) {
  const stale = outputs.filter(
    ([file, text]) => !fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text,
  );
  for (const [file] of stale) console.error(`Tài liệu đã cũ: ${fileURLToPath(file)}`);
  process.exit(stale.length ? 1 : 0);
}
for (const [file, text] of outputs) fs.writeFileSync(file, text);
console.log(`Đã ghi ${cases.length} ca kiểm thử, phủ ${coverage.length} yêu cầu.`);
