import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { PROMOTIONS } from '../../src/domain/promotions.mjs';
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
    ['CT07', '/api/promotions'],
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

  test('CT08 [RQ09] Tra và hủy đơn khớp đặc tả ở mọi trạng thái và mọi mã lỗi', async () => {
    let current = Date.now();
    const clocked = await startTestServer({ now: () => new Date(current) });
    const seen = { get: new Set(), post: new Set() };
    const verify = async (method, id) => {
      const suffix = method === 'POST' ? '/cancel' : '';
      const response = await clocked.get(`/api/orders/${id}${suffix}`, { method });
      const body = await response.json();
      const template = `/api/orders/{id}${suffix}`;
      assert.deepEqual(contractErrors(method, template, response.status, body), []);
      seen[method.toLowerCase()].add(String(response.status));
    };
    try {
      const delivered = (await clocked.postOrder(order())).body.id;
      const collected = (await clocked.postOrder(order({ fulfilment: pickup }))).body.id;
      const cancelled = (await clocked.postOrder(order())).body.id;
      await verify('POST', cancelled);
      await verify('GET', cancelled);
      for (const seconds of [0, 30, 60, 90]) {
        current += seconds * 1000;
        await verify('GET', delivered);
        await verify('GET', collected);
      }
      await verify('POST', delivered);
      await verify('GET', 'MOC-00000-00000');
      await verify('POST', 'MOC-00000-00000');
    } finally {
      await clocked.close();
    }
    for (const [method, template] of [
      ['get', '/api/orders/{id}'],
      ['post', '/api/orders/{id}/cancel'],
    ])
      assert.deepEqual(
        Object.keys(spec.paths[template][method].responses).filter((x) => !seen[method].has(x)),
        [],
      );
  });
  test('CT09 [RQ09] Đặc tả nêu đúng các mã ưu đãi đang có trong mã nguồn', () => {
    const codes = PROMOTIONS.map((promotion) => promotion.code);
    const { PromotionList, Order } = spec.components.schemas;
    assert.deepEqual(PromotionList.properties.promotions.items.properties.code.enum, codes);
    assert.deepEqual(Order.properties.promo.enum, ['', ...codes]);
  });
});
