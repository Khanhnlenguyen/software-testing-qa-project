/**
 * Kiểm tra nhanh một bản đang chạy, thường là web công khai sau khi triển khai.
 *   node scripts/smoke-test.mjs https://dia-chi-web
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { SECURITY_HEADERS } from '../src/http/respond.mjs';

const base = process.argv[2]?.replace(/\/$/, '');
if (!base) {
  console.error('Cách dùng: node scripts/smoke-test.mjs <địa chỉ web>');
  process.exit(2);
}
const get = (path, init) => fetch(base + path, init);
const getJson = async (path, init) => {
  const response = await get(path, init);
  return { status: response.status, body: await response.json() };
};
const order = {
  customer: { name: 'Kiểm tra tự động', phone: '0900000000', address: 'Địa chỉ tổng hợp số 09' },
  items: [{ id: 'coffee', size: 'L', sugar: '50', ice: '100', note: '', qty: 2 }],
  promo: 'MOC10',
};
const place = (body, key) =>
  getJson('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify(body),
  });

const checks = {
  'Sáu trang chính mở được': async () => {
    for (const [path, text] of [
      ['/', 'Mộc Coffee House'],
      ['/lab', 'TRAFFIC INSIGHTS'],
      ['/san-loi', 'Tủ tiêu bản'],
      ['/chat-luong', 'Bảng điều khiển kiểm thử'],
      ['/dot-bien', 'Phòng đột biến'],
      ['/mat-mang', 'Phòng mất mạng'],
    ]) {
      const response = await get(path);
      assert.equal(response.status, 200, path);
      assert.ok((await response.text()).includes(text), path);
    }
  },
  'Trang lạ trả 404 có hướng dẫn': async () => {
    const response = await get('/duong-dan-khong-co');
    assert.equal(response.status, 404);
    assert.match(await response.text(), /Về trang chủ/);
  },
  'Trang và API đều có tiêu đề bảo mật': async () => {
    for (const path of ['/', '/api/products'])
      for (const [name, value] of Object.entries(SECURITY_HEADERS))
        assert.equal((await get(path)).headers.get(name), value, `${path} ${name}`);
  },
  'Mô-đun, manifest và service worker đúng kiểu nội dung': async () => {
    for (const [path, type] of [
      ['/domain/shop-logic.mjs', /javascript/],
      ['/domain/brew/recipe.mjs', /javascript/],
      ['/orders/order-service.mjs', /javascript/],
      ['/js/mutation-suite.js', /javascript/],
      ['/data/mutation-lab.json', /json/],
      ['/js/shop.js', /javascript/],
      ['/sw.js', /javascript/],
      ['/manifest.webmanifest', /json/],
      ['/data/quality.json', /json/],
    ]) {
      const response = await get(path);
      assert.equal(response.status, 200, path);
      assert.match(response.headers.get('content-type'), type, path);
    }
  },
  'Danh mục có 6 món, có 3 mã ưu đãi': async () => {
    assert.equal((await getJson('/api/products')).body.products.length, 6);
    assert.equal((await getJson('/api/promotions')).body.promotions.length, 3);
  },
  'Đặt đơn, gửi lại, tra cứu và hủy': async () => {
    const key = randomUUID();
    const created = await place(order, key);
    assert.deepEqual([created.status, created.body.total], [201, 114_000]);
    const again = await place(order, key);
    assert.deepEqual([again.status, again.body.id], [200, created.body.id]);
    const path = `/api/orders/${created.body.id}`;
    assert.equal((await getJson(path)).body.status, 'received');
    assert.equal((await getJson(`${path}/cancel`, { method: 'POST' })).body.status, 'cancelled');
    assert.equal((await getJson(path)).body.status, 'cancelled');
  },
  '10 yêu cầu đồng thời cùng khóa chỉ tạo một đơn': async () => {
    const key = randomUUID();
    const replies = await Promise.all(Array.from({ length: 10 }, () => place(order, key)));
    assert.equal(replies.filter((reply) => reply.status === 201).length, 1);
    assert.equal(new Set(replies.map((reply) => reply.body.id)).size, 1);
  },
  'Đơn sai bị từ chối': async () => {
    const empty = await place({ ...order, items: [] }, randomUUID());
    assert.deepEqual([empty.status, empty.body.message], [422, 'Giỏ hàng đang trống.']);
  },
  'Tuyến đo tải không mở trên web công khai': async () => {
    const { body } = await getJson('/api/health');
    if (body.runtime === 'node') return;
    for (const path of ['/api/work', '/api/load', '/api/results'])
      assert.equal((await get(path)).status, 404, path);
  },
};

let failed = 0;
for (const [name, check] of Object.entries(checks)) {
  const started = performance.now();
  try {
    await check();
    console.log(`✓ ${name} (${Math.round(performance.now() - started)} ms)`);
  } catch (error) {
    failed++;
    console.error(`✗ ${name}\n  ${error.message.split('\n').slice(0, 6).join('\n  ')}`);
  }
}
console.log(`\n${Object.keys(checks).length - failed}/${Object.keys(checks).length} bước đạt.`);
process.exit(failed ? 1 : 0);
