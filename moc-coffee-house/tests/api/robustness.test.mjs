import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { order } from '../support/fixtures.mjs';
import { startTestServer } from '../support/test-server.mjs';

describe('Độ bền và bảo mật HTTP', () => {
  let app;
  before(async () => (app = await startTestServer()));
  after(() => app.close());

  const assertAlive = async () => {
    const response = await app.get('/api/health');
    assert.equal(response.status, 200);
    assert.equal((await response.json()).ok, true);
  };

  test('AP11 [RQ08] Đường dẫn "//" trả 400 và không làm sập máy chủ', async () => {
    const reply = await app.raw('GET // HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n');
    assert.match(reply, /^HTTP\/1\.1 400 /);
    await assertAlive();
  });
  for (const [id, raw] of [
    ['BN23', 'null'],
    ['BN24', '[]'],
    ['BN25', '{'],
  ])
    test(`${id} [RQ04] Nội dung JSON ${raw} trả về 400`, async () => {
      assert.equal((await app.postOrder(raw)).status, 400);
    });
  test('BN28 [RQ08] Máy chủ vẫn phục vụ sau một loạt dữ liệu sai', async () => {
    for (const raw of ['null', '{', '{}', '"x"', '{"items":[null]}']) await app.postOrder(raw);
    await assertAlive();
  });
  test('AP12 [RQ08] Nội dung vượt 20.000 byte trả về 413', async () => {
    const big = JSON.stringify({ ...order(), filler: 'x'.repeat(20_001) });
    assert.equal((await app.postOrder(big)).status, 413);
    await assertAlive();
  });
  test('AP13 [RQ08] Thiếu Content-Type JSON trả về 415', async () => {
    const { status } = await app.postOrder(order(), { headers: { 'Content-Type': 'text/plain' } });
    assert.equal(status, 415);
  });
  test('AP14 [RQ08] Sai phương thức trả về 405 kèm tiêu đề Allow', async () => {
    for (const [method, pathname, allow] of [
      ['GET', '/api/orders', 'POST'],
      ['DELETE', '/api/load', 'GET, POST'],
      ['POST', '/', 'GET, HEAD'],
    ]) {
      const response = await app.get(pathname, { method });
      assert.deepEqual([response.status, response.headers.get('allow')], [405, allow]);
    }
  });
  test('AP15 [RQ08] Đường dẫn lạ trả về 404 dạng JSON', async () => {
    for (const pathname of ['/khong-co', '/api/toString', '/api/constructor', '/assets/']) {
      const response = await app.get(pathname);
      assert.equal(response.status, 404, pathname);
      assert.ok((await response.json()).message);
    }
  });
  test('AP16 [RQ10] Không đọc được tệp ngoài danh sách cho phép', async () => {
    for (const target of [
      '/../package.json',
      '/assets/../../package.json',
      '/assets/..%2f..%2fpackage.json',
      '/src/app.mjs',
      '/package.json',
    ]) {
      const reply = await app.raw(`GET ${target} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`);
      assert.match(reply, /^HTTP\/1\.1 404 /, target);
    }
  });
  test('AP17 [RQ10] Trang và API đều có tiêu đề bảo mật', async () => {
    for (const pathname of ['/', '/api/products', '/khong-co']) {
      const { headers } = await app.get(pathname);
      assert.equal(headers.get('x-content-type-options'), 'nosniff');
      assert.match(headers.get('content-security-policy'), /default-src 'self'/);
      assert.match(headers.get('content-security-policy'), /frame-ancestors 'none'/);
    }
  });
});

test('AP18 [RQ08] Lỗi nội bộ trả về 500 chung chung, không lộ chi tiết', async () => {
  const logged = [];
  const app = await startTestServer({
    products: null,
    logger: { info() {}, error: (...args) => logged.push(args) },
  });
  const { status, body } = await app.postOrder(order());
  await app.close();
  assert.equal(status, 500);
  assert.deepEqual(body, { message: 'Máy chủ gặp lỗi không mong đợi.' });
  assert.equal(logged.length, 1);
});
