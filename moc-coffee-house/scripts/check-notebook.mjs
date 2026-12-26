/**
 * Báo lỗi khi notebook biểu đồ chưa chạy trọn vẹn, chạy trên số liệu cũ, hoặc thiếu hình mà README dùng.
 * Chạy lại bằng `npm run readme:charts`.
 */
import fs from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = (path) => fs.readFileSync(new URL(path, root), 'utf8');
const problems = [];

const { cells } = JSON.parse(read('docs/bieu-do/bieu-do.ipynb'));
const code = cells.filter((cell) => cell.cell_type === 'code');
code.forEach((cell, index) => {
  if (cell.execution_count !== index + 1)
    problems.push(`Ô mã thứ ${index + 1} chưa chạy theo thứ tự.`);
  if (cell.outputs.some((output) => output.output_type === 'error'))
    problems.push(`Ô mã thứ ${index + 1} bị lỗi.`);
});

const { generatedAt } = JSON.parse(read('moc-coffee-house/public/data/quality.json'));
const printed = code.flatMap((cell) => cell.outputs.map(({ text }) => [text].flat().join('')));
if (!printed.some((text) => text.includes(generatedAt)))
  problems.push(`Notebook chưa chạy trên số liệu đo lúc ${generatedAt}.`);

for (const page of ['README.md', 'README.en.md', 'docs/architecture.md', 'docs/test-strategy.md'])
  for (const [, source] of read(page).matchAll(/<img src="([^":]+)"/g))
    if (!fs.existsSync(new URL(source, new URL(page, root))))
      problems.push(`${page} dùng hình không tồn tại: ${source}`);

if (problems.length) {
  console.error([...problems, 'Chạy npm run readme:charts rồi commit lại.'].join('\n'));
  process.exit(1);
}
console.log(`Notebook có ${code.length} ô mã, đã chạy trên số liệu đo lúc ${generatedAt}.`);
