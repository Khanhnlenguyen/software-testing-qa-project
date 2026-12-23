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
    assert.ok(html.includes('Mộc Coffee House') && html.includes('/store.js'));
  });
  test('API02 [RQ01] Danh mục có 6 sản phẩm', async () => {
    const response = await app.get('/api/products');
    assert.equal(response.status, 200);
    assert.equal((await response.json()).products.length, 6);
  });
  test('API03 [RQ01] Mọi ảnh trong danh mục tải được', async () => {
    const { products } = await (await app.get('/api/products')).json();
    for (const { image } of products) {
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
    for (const file of ['/store.js', '/lab.js', '/domain/shop-logic.mjs', '/domain/rules.mjs']) {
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
  test('AP10 [RQ01] Trình duyệt xin favicon không gây lỗi 404', async () => {
    assert.equal((await app.get('/favicon.ico')).status, 204);
  });
});
