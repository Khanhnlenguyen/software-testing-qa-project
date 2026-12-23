import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as fc from 'fast-check';
import { products } from '../../src/domain/catalog.mjs';
import {
  calculateCartTotals,
  itemKey,
  quoteCart,
  restoreCart,
} from '../../src/domain/shop-logic.mjs';
import { PROMOTIONS } from '../../src/domain/promotions.mjs';
import { pickup } from '../support/fixtures.mjs';

const line = fc.record({
  id: fc.constantFrom(...products.map((product) => product.id)),
  size: fc.constantFrom('M', 'L'),
  sugar: fc.constantFrom('0', '50', '100'),
  ice: fc.constantFrom('0', '50', '100'),
  note: fc.string({ maxLength: 20 }),
  qty: fc.integer({ min: 1, max: 10 }),
});
const cart = fc.uniqueArray(line, {
  minLength: 1,
  maxLength: 12,
  selector: (entry) => itemKey({ ...entry, note: entry.note.trim() }),
});
const code = fc.constantFrom(...PROMOTIONS.map((promotion) => promotion.code));
const fulfilment = fc.constantFrom({ method: 'delivery' }, pickup);
const moment = fc.date({
  min: new Date('2026-01-01T00:00:00Z'),
  max: new Date('2027-01-01T00:00:00Z'),
  noInvalidDate: true,
});
const totals = (items, ...rest) => calculateCartTotals(items, products, ...rest);

/** Mỗi tính chất được thử với 500 giỏ hàng sinh ngẫu nhiên. */
const check = (property) => fc.assert(property, { numRuns: 500 });

describe('Tính chất luôn đúng với mọi giỏ hàng hợp lệ', () => {
  test('PB01 [RQ03] Tổng tiền luôn bằng tiền hàng trừ giảm giá cộng phí', () => {
    check(
      fc.property(cart, fc.constantFrom('', 'MOC10'), (items, promo) => {
        const t = totals(items, promo);
        assert.equal(t.total, t.subtotal - t.discount + t.shipping);
        assert.ok(t.total > 0);
      }),
    );
  });
  test('PB02 [RQ03] Giảm giá không vượt 10% và không vượt trần', () => {
    check(
      fc.property(cart, (items) => {
        const { subtotal, discount } = totals(items, 'MOC10');
        assert.ok(discount <= subtotal * 0.1 && discount <= 30000);
        assert.ok(discount === subtotal * 0.1 || discount === 30000);
      }),
    );
  });
  test('PB03 [RQ02] Thứ tự món không ảnh hưởng tổng tiền', () => {
    check(
      fc.property(cart, (items) => {
        assert.equal(totals(items).total, totals([...items].reverse()).total);
      }),
    );
  });
  test('PB04 [RQ03] Nhận tại quầy không bao giờ đắt hơn giao hàng', () => {
    check(
      fc.property(cart, (items) => {
        assert.ok(totals(items, '', pickup).total <= totals(items).total);
      }),
    );
  });
  test('PB05 [RQ06] Khôi phục giỏ hợp lệ giữ nguyên tổng tiền với mọi dữ liệu rác chen vào', () => {
    check(
      fc.property(cart, fc.array(fc.anything(), { maxLength: 5 }), (items, junk) => {
        const restored = restoreCart([...junk, ...items], products);
        assert.equal(totals(restored).total, totals(items).total);
      }),
    );
  });
  test('PB06 [RQ03] Báo giá không bao giờ lỗi và không bao giờ đắt hơn khi thêm mã', () => {
    check(
      fc.property(cart, code, fulfilment, moment, (items, promo, method, now) => {
        const plain = quoteCart(items, products, '', method, now);
        const quoted = quoteCart(items, products, promo, method, now);
        assert.ok(quoted.total <= plain.total);
        if (quoted.promoIssue) assert.equal(quoted.total, plain.total);
      }),
    );
  });
  test('PB07 [RQ03] Dùng mã được gợi ý tiết kiệm đúng số tiền đã hứa và là mức tốt nhất', () => {
    check(
      fc.property(cart, fulfilment, moment, (items, method, now) => {
        const plain = quoteCart(items, products, '', method, now);
        const all = PROMOTIONS.map(
          (promotion) => quoteCart(items, products, promotion.code, method, now).total,
        );
        const best = Math.min(plain.total, ...all);
        const saving = plain.suggestion?.saving ?? 0;
        assert.equal(plain.total - saving, best);
        if (plain.suggestion)
          assert.equal(quoteCart(items, products, plain.suggestion.code, method, now).total, best);
      }),
    );
  });
});
