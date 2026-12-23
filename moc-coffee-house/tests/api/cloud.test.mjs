import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { describe, test } from 'node:test';
import { createCloudApi } from '../../src/cloud/cloud-api.mjs';
import { SECURITY_HEADERS } from '../../src/http/respond.mjs';
import { contractErrors } from '../support/contract.mjs';
import { createFakeBlobs } from '../support/fake-blobs.mjs';
import { item, order, pickup } from '../support/fixtures.mjs';
import { startTestServer } from '../support/test-server.mjs';

const ORIGIN = 'https://moc.example';
const silent = { info() {}, error() {} };

function cloud({ blobs = createFakeBlobs(), start = '2026-12-23T08:00:00.000Z' } = {}) {
  let current = Date.parse(start);
  const handle = createCloudApi({ blobs, logger: silent, now: () => new Date(current) });
  return {
    blobs,
    wait: (seconds) => (current += seconds * 1000),
    async call(method, path, { body, key = randomUUID() } = {}) {
      const response = await handle(
        new Request(ORIGIN + path, {
          method,
          ...(body !== undefined && {
            headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
            body: typeof body === 'string' ? body : JSON.stringify(body),
          }),
        }),
      );
      return { status: response.status, headers: response.headers, body: await response.json() };
    },
  };
}

describe('API trên đám mây', () => {
  test('CL01 [RQ17] Đặt, tra, hủy và gửi lại đơn trên kho Blobs', async () => {
    const app = cloud();
    const key = randomUUID();
    const placed = await app.call('POST', '/api/orders', { body: order(), key });
    assert.equal(placed.status, 201);
    const again = await app.call('POST', '/api/orders', { body: order(), key });
    assert.deepEqual([again.status, again.body], [200, placed.body]);
    const path = `/api/orders/${placed.body.id}`;
    assert.deepEqual((await app.call('GET', path)).body, placed.body);
    assert.equal((await app.call('POST', `${path}/cancel`)).body.status, 'cancelled');
    app.wait(600);
    assert.equal((await app.call('GET', path)).body.status, 'cancelled');
  });
  test('CL02 [RQ17] 20 yêu cầu cùng khóa tới nhiều phiên bản hàm chỉ tạo một đơn', async () => {
    const blobs = createFakeBlobs();
    const key = randomUUID();
    const replies = await Promise.all(
      Array.from({ length: 20 }, () =>
        cloud({ blobs }).call('POST', '/api/orders', { body: order(), key }),
      ),
    );
    assert.equal(replies.filter((reply) => reply.status === 201).length, 1);
    assert.equal(new Set(replies.map((reply) => reply.body.id)).size, 1);
    assert.equal(blobs.entries.size, 1);
  });
  test('CL03 [RQ17] Tuyến đo tải không mở ra ngoài Internet', async () => {
    for (const path of ['/api/work', '/api/load', '/api/results'])
      assert.equal((await cloud().call('GET', path)).status, 404, path);
  });
  test('CL04 [RQ17] Hàm đám mây tự gắn tiêu đề bảo mật cho mọi phản hồi', async () => {
    for (const path of ['/api/products', '/api/orders/MOC-00000-00000', '/khac']) {
      const { headers } = await cloud().call('GET', path);
      for (const [name, value] of Object.entries(SECURITY_HEADERS))
        assert.equal(headers.get(name), value, `${path} ${name}`);
    }
  });
  test('CL05 [RQ17] Health báo đúng môi trường và khớp đặc tả', async () => {
    const { status, body } = await cloud().call('GET', '/api/health');
    assert.deepEqual(body, { ok: true, runtime: 'netlify' });
    assert.deepEqual(contractErrors('GET', '/api/health', status, body), []);
  });
  test('CL07 [RQ17] Yêu cầu không có nội dung được trả lời 400 thay vì lỗi 500', async () => {
    const response = await createCloudApi({ blobs: createFakeBlobs(), logger: silent })(
      new Request(`${ORIGIN}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    assert.equal(response.status, 400);
  });
  test('CL06 [RQ17] Đám mây và máy chủ cục bộ trả lời giống nhau với cùng yêu cầu', async () => {
    const now = () => new Date('2026-12-23T08:00:00.000Z');
    const local = await startTestServer({ now });
    const remote = cloud();
    const key = 'khoa-so-sanh';
    const requests = [
      ['GET', '/api/products'],
      ['GET', '/api/promotions'],
      ['POST', '/api/orders', order()],
      ['POST', '/api/orders', order()],
      ['POST', '/api/orders', order({ promo: 'FREESHIP' })],
      ['POST', '/api/orders', order({ fulfilment: pickup, items: [item({ id: 'matcha' })] })],
      ['POST', '/api/orders', '{'],
      ['POST', '/api/orders', order({ items: [] })],
      ['DELETE', '/api/orders'],
      ['GET', '/api/orders/MOC-00000-00000'],
      ['GET', '/api/khong-co'],
    ];
    try {
      for (const [method, path, body] of requests) {
        const response = await local.get(path, {
          method,
          ...(body !== undefined && {
            headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
            body: typeof body === 'string' ? body : JSON.stringify(body),
          }),
        });
        const expected = { status: response.status, body: await response.json() };
        const actual = await remote.call(method, path, { body, key });
        assert.deepEqual(
          { status: actual.status, body: actual.body },
          expected,
          `${method} ${path}`,
        );
      }
    } finally {
      await local.close();
    }
  });
});
