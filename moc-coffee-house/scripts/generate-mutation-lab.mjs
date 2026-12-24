/**
 * Dựng dữ liệu cho trang /dot-bien từ chính mã nguồn và bộ unit test của dự án.
 *   node scripts/generate-mutation-lab.mjs           ghi public/js/mutation-suite.js và public/data/mutation-lab.json
 *   node scripts/generate-mutation-lab.mjs --check   báo lỗi nếu hai tệp đó đã cũ so với mã nguồn
 * Việc cấy đột biến do bộ cấy của Stryker thực hiện, nên danh sách trùng với `npm run test:mutation`.
 */
import fs from 'node:fs';
import { createInstrumenter } from '@stryker-mutator/instrumenter';
import { build } from 'esbuild';
import { createInjector } from 'typed-inject';

const root = new URL('../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SOURCES = [
  ['domain/shop-logic.mjs', 'Giỏ hàng và tính tiền'],
  ['domain/promotions.mjs', 'Ưu đãi'],
  ['domain/order-status.mjs', 'Hành trình đơn'],
  ['orders/order-service.mjs', 'Tạo và hủy đơn'],
  ['domain/product-search.mjs', 'Tìm món'],
];
const SUITES = [
  'cart',
  'pricing',
  'promotions',
  'customer',
  'order-status',
  'order-service',
  'product-search',
];

/** Đột biến không thể phát hiện vì chương trình sau khi đổi vẫn cho cùng kết quả với mọi đầu vào. */
const EQUIVALENTS = [
  {
    file: 'domain/shop-logic.mjs',
    code: "fulfilment = { method: 'delivery' }",
    reason: 'thiếu cách nhận món thì hàm normalizeFulfilment vẫn hiểu là giao hàng.',
  },
  {
    file: 'domain/product-search.mjs',
    code: "sort = 'default'",
    reason: 'mọi giá trị sắp xếp lạ đều giữ nguyên thứ tự của thực đơn, giống giá trị mặc định.',
  },
];

const silent = Object.fromEntries(
  ['trace', 'debug', 'info', 'warn', 'error', 'fatal'].map((level) => [level, () => {}]),
);
for (const level of ['Trace', 'Debug', 'Info', 'Warn', 'Error', 'Fatal'])
  silent[`is${level}Enabled`] = () => false;

const instrumenter = createInjector()
  .provideValue('logger', silent)
  .injectFunction(createInstrumenter);
const files = SOURCES.map(([name]) => ({
  name: `${root}src/${name}`,
  mutate: true,
  content: fs.readFileSync(`${root}src/${name}`, 'utf8').replaceAll('\r\n', '\n'),
}));
const instrumented = await instrumenter.instrument(files, {
  plugins: null,
  ignorers: [],
  excludedMutations: [],
});

const mutated = new Map(
  instrumented.files.map(({ name, content }) => [name.split('/src/')[1], content]),
);
const SHIMS = { 'node:test': 'node-test', 'node:assert/strict': 'node-assert' };

const plugin = {
  name: 'mutation-lab',
  setup(bundle) {
    bundle.onResolve({ filter: /^node:/ }, ({ path }) => ({
      path: `${root}scripts/mutation-lab/${SHIMS[path]}.mjs`,
    }));
    bundle.onResolve({ filter: /^suite:/ }, ({ path }) => ({
      path: `${root}tests/unit/${path.slice(6)}.test.mjs`,
    }));
    bundle.onLoad({ filter: /src[\\/].*\.mjs$/ }, ({ path }) => {
      const contents = mutated.get(path.replaceAll('\\', '/').split('/src/')[1]);
      return contents === undefined ? undefined : { contents, loader: 'js' };
    });
  },
};

const { outputFiles } = await build({
  stdin: {
    contents: `${SUITES.map((file) => `import 'suite:${file}';`).join('\n')}\nimport './scripts/mutation-lab/worker.mjs';`,
    resolveDir: root,
  },
  bundle: true,
  write: false,
  format: 'iife',
  minifyWhitespace: true,
  minifySyntax: false,
  charset: 'utf8',
  target: 'es2022',
  legalComments: 'none',
  banner: {
    js: [
      '/* Tệp sinh tự động bởi scripts/generate-mutation-lab.mjs, không sửa tay. Phần cấy đột biến: Stryker Mutator, Apache-2.0. */',
      "globalThis.setImmediate??=(run)=>setTimeout(run,0);globalThis.__stryker__={activeMutant:new URL(self.location.href).searchParams.get('mutant')??undefined,mutantCoverage:{static:{},perTest:{}}};",
    ].join('\n'),
  },
  plugins: [plugin],
});

const lab = {
  files: SOURCES.map(([name, title], index) => ({
    name,
    title,
    source: files[index].content,
    mutants: instrumented.mutants
      .filter((mutant) => mutant.fileName === files[index].name)
      .map(({ id, mutatorName, replacement, location: { start, end } }) => ({
        id,
        mutator: mutatorName,
        replacement,
        from: [start.line, start.column],
        to: [end.line, end.column],
      })),
  })),
};

/** Gắn lý do cho từng đột biến nằm trọn trong đoạn mã đã khai báo ở trên. */
lab.equivalents = Object.fromEntries(
  EQUIVALENTS.flatMap(({ file, code, reason }) => {
    const { source, mutants } = lab.files.find(({ name }) => name === file);
    const lines = source.split('\n');
    return mutants
      .filter(({ from, to }) => {
        const start = lines[from[0]].indexOf(code);
        return start >= 0 && from[0] === to[0] && from[1] >= start && to[1] <= start + code.length;
      })
      .map(({ id }) => [id, reason]);
  }),
);

const outputs = {
  'public/js/mutation-suite.js': outputFiles[0].text,
  'public/data/mutation-lab.json': `${JSON.stringify(lab)}\n`,
};
const check = process.argv.includes('--check');
for (const [file, content] of Object.entries(outputs)) {
  if (!check) fs.writeFileSync(root + file, content);
  else if (fs.readFileSync(root + file, 'utf8').replaceAll('\r\n', '\n') !== content)
    throw new Error(`${file} đã cũ. Chạy npm run mutation-lab rồi commit lại.`);
}
const total = lab.files.reduce((sum, file) => sum + file.mutants.length, 0);
console.log(`${check ? 'Khớp' : 'Đã ghi'}: ${total} đột biến trong ${lab.files.length} tệp.`);
