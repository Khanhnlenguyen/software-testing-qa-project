import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { contractErrors, spec } from '../support/contract.mjs';
import { customer, item, order, pickup } from '../support/fixtures.mjs';
import { startTestServer } from '../support/test-server.mjs';

describe('Hợp đồng OpenAPI', () => {
  let app;
  before(async () => (app = await startTestServer({ loadRequests: 5 })));
  after(() => app.close());

  for (const [id, pathname] of [
    ['CT01', '/api/products'],
    ['CT02', '/api/health'],
    ['CT03', '/api/work'],
    ['CT04', '/api/load'],
    ['CT05', '/api/results'],
  ])
    test(`${id} [RQ09] GET ${pathname} khớp đặc tả`, async () => {
      const response = await app.get(pathname);
      assert.deepEqual(contractErrors('GET', pathname, response.status, await response.json()), []);
    });

  test('CT06 [RQ09] Mọi nhánh của POST /api/orders khớp đặc tả', async () => {
    const key = 'khoa-hop-dong';
    const replies = [
      await app.postOrder(order(), { key }),
      await app.postOrder(order(), { key }),
      await app.postOrder(order({ promo: '' }), { key }),
      await app.postOrder(order({ fulfilment: pickup })),
      await app.postOrder('{'),
      await app.postOrder(order({ filler: 'x'.repeat(20_001) })),
      await app.postOrder(order(), { headers: { 'Content-Type': 'text/plain' } }),
      await app.postOrder(order({ customer: customer({ phone: '' }) })),
      await app.postOrder(order({ items: [item({ qty: 0 })] })),
    ];
    for (const { status, body } of replies)
      assert.deepEqual(contractErrors('POST', '/api/orders', status, body), [], String(status));
    const declared = Object.keys(spec.paths['/api/orders'].post.responses).map(Number);
    const seen = new Set(replies.map((reply) => reply.status));
    assert.deepEqual(
      declared.filter((status) => !seen.has(status)),
      [],
      'Có mã trạng thái trong đặc tả chưa được kiểm thử',
    );
  });
});
