import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { startTestServer } from '../support/test-server.mjs';

describe('Trang và tài nguyên tĩnh', () => {
  let app;
  before(async () => (app = await startTestServer()));
  after(() => app.close());

  test('API01 [RQ01] Trang chủ được phục vụ', async () => {
    const response = await app.get('/');
    const html = await response.text();
    assert.equal(response.status, 200);
    assert.ok(html.includes('Mộc Coffee House') && html.includes('/js/shop.js'));
  });
  test('API02 [RQ01] Danh mục có 6 sản phẩm', async () => {
    const response = await app.get('/api/products');
    assert.equal(response.status, 200);
    assert.equal((await response.json()).products.length, 6);
  });
  test('API03 [RQ01] Mọi ảnh trong danh mục tải được', async () => {
    const { products } = await (await app.get('/api/products')).json();
    for (const image of products.flatMap((product) => [product.image, product.thumb])) {
      const response = await app.get(image);
      assert.deepEqual(
        [response.status, response.headers.get('content-type')],
        [200, 'image/webp'],
      );
      assert.ok((await response.arrayBuffer()).byteLength > 1000);
    }
  });
  test('API24 [RQ01] Trang Lab tách khỏi cửa hàng', async () => {
    const response = await app.get('/lab');
    assert.equal(response.status, 200);
    assert.ok((await response.text()).includes('TRAFFIC INSIGHTS'));
  });
  test('API25 [RQ01] JavaScript và mô-đun đúng kiểu MIME', async () => {
    for (const file of [
      '/js/shop.js',
      '/js/lab.js',
      '/sw.js',
      '/domain/shop-logic.mjs',
      '/domain/bug-hunt/engine.mjs',
      '/domain/brew/recipe.mjs',
      '/orders/order-service.mjs',
    ]) {
      const response = await app.get(file);
      assert.equal(response.status, 200, file);
      assert.match(response.headers.get('content-type'), /^text\/javascript/);
    }
  });
  test('AP09 [RQ01] HEAD trả tiêu đề mà không có nội dung', async () => {
    const response = await app.get('/', { method: 'HEAD' });
    assert.equal(response.status, 200);
    assert.ok(Number(response.headers.get('content-length')) > 0);
    assert.equal(await response.text(), '');
  });
  test('AP10 [RQ01] Trình duyệt xin favicon nhận được ảnh', async () => {
    const response = await app.get('/favicon.ico');
    assert.deepEqual([response.status, response.headers.get('content-type')], [200, 'image/png']);
  });
  for (const [id, page, text] of [
    ['AP28', '/san-loi', 'Tủ tiêu bản'],
    ['AP29', '/chat-luong', 'Chất lượng'],
    ['AP40', '/dot-bien', 'Phòng đột biến'],
    ['AP41', '/mat-mang', 'Phòng mất mạng'],
  ])
    test(`${id} [RQ01] Trang ${page} được phục vụ`, async () => {
      const response = await app.get(page);
      assert.equal(response.status, 200);
      assert.ok((await response.text()).includes(text));
    });
  test('AP30 [RQ01] Mọi liên kết và tài nguyên trong các trang đều tồn tại', async () => {
    const seen = new Set();
    for (const page of [
      '/',
      '/lab',
      '/san-loi',
      '/chat-luong',
      '/dot-bien',
      '/mat-mang',
      '/khong-co',
    ]) {
      const html = await (await app.get(page)).text();
      for (const [, link] of html.matchAll(/(?:href|src|srcset)="(\/[^"#]*)/g)) seen.add(link);
    }
    assert.ok(seen.size > 20);
    for (const link of seen) assert.equal((await app.get(link)).status, 200, link);
  });
  test('AP31 [RQ01] Mọi mô-đun được import trong trình duyệt đều tải được', async () => {
    const queue = [
      '/js/shop.js',
      '/js/san-loi.js',
      '/js/chat-luong.js',
      '/js/dot-bien.js',
      '/js/mat-mang.js',
      '/js/theme.js',
      '/js/theme-toggle.js',
      '/js/pwa.js',
    ];
    const seen = new Set();
    while (queue.length) {
      const file = queue.pop();
      if (seen.has(file)) continue;
      seen.add(file);
      const response = await app.get(file);
      assert.equal(response.status, 200, file);
      const imports = (await response.text()).matchAll(/from '([^']+)'|import\(?\s*'([^']+)'/g);
      for (const [, first, second] of imports)
        queue.push(new URL(first ?? second, `http://x${file}`).pathname);
    }
    assert.ok(seen.size > 15);
  });
});

describe('Ứng dụng web cài được', () => {
  let app;
  before(async () => (app = await startTestServer()));
  after(() => app.close());

  test('AP32 [RQ14] Manifest đủ trường để cài và biểu tượng đúng kích thước khai báo', async () => {
    const response = await app.get('/manifest.webmanifest');
    assert.match(response.headers.get('content-type'), /^application\/manifest\+json/);
    const manifest = await response.json();
    assert.deepEqual(
      [manifest.start_url, manifest.display, manifest.lang],
      ['/', 'standalone', 'vi'],
    );
    for (const { src, sizes } of manifest.icons) {
      const png = Buffer.from(await (await app.get(src)).arrayBuffer());
      assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes, src);
    }
  });
  test('AP33 [RQ14] Danh sách lưu sẵn của service worker đủ và không trỏ tới tệp thiếu', async () => {
    const worker = await (await app.get('/sw.js')).text();
    const shell = new Set(
      [
        ...worker
          .split('const SHELL = [')[1]
          .split('];')[0]
          .matchAll(/'([^']+)'/g),
      ].map(([, url]) => url),
    );
    for (const url of shell) assert.equal((await app.get(url)).status, 200, url);

    const html = await (await app.get('/')).text();
    const needed = [...html.matchAll(/(?:href|src|srcset)="(\/(?:css|js)\/[^"]+)"/g)].map(
      ([, url]) => url,
    );
    const queue = [...needed];
    while (queue.length) {
      const file = queue.pop();
      assert.ok(shell.has(file), `Service worker thiếu ${file}`);
      if (file.endsWith('.css')) continue;
      const source = await (await app.get(file)).text();
      for (const [, first, second] of source.matchAll(/from '([^']+)'|import\(?\s*'([^']+)'/g))
        queue.push(new URL(first ?? second, `http://x${file}`).pathname);
    }
  });
});
