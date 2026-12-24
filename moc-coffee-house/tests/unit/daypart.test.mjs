import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { products } from '../../src/domain/catalog.mjs';
import { DAYPARTS, daypartOf } from '../../src/domain/daypart.mjs';
import { evaluatePromotion } from '../../src/domain/promotions.mjs';

/** Giờ Việt Nam, để ca kiểm thử không phụ thuộc múi giờ của máy chạy. */
const at = (clock) => new Date(`2026-12-24T${clock}:00+07:00`);

describe('Gợi ý món theo buổi', () => {
  for (const [id, clock, part, drink] of [
    ['DP01', '00:00', 'late', 'tea'],
    ['DP02', '04:59', 'late', 'tea'],
    ['DP03', '05:00', 'morning', 'coffee'],
    ['DP04', '10:59', 'morning', 'coffee'],
    ['DP05', '11:00', 'noon', 'coldbrew'],
    ['DP06', '13:59', 'noon', 'coldbrew'],
    ['DP07', '14:00', 'afternoon', 'matcha'],
    ['DP08', '16:59', 'afternoon', 'matcha'],
    ['DP09', '17:00', 'evening', 'peach'],
    ['DP10', '21:59', 'evening', 'peach'],
    ['DP11', '22:00', 'late', 'tea'],
    ['DP12', '23:59', 'late', 'tea'],
  ])
    test(`${id} [RQ18] ${clock} gợi ý món của buổi ${part}`, () => {
      const found = daypartOf(at(clock));
      assert.deepEqual([found.id, found.drink], [part, drink]);
    });
  test('DP13 [RQ18] Lời chào nhắc CHIEU20 đúng vào lúc mã dùng được', () => {
    const lines = [{ category: 'tea', lineTotal: 50_000 }];
    for (let minute = 0; minute < 24 * 60; minute++) {
      const now = new Date(at('00:00').getTime() + minute * 60_000);
      const { reason } = evaluatePromotion('CHIEU20', { lines, now });
      assert.equal(daypartOf(now).greeting.includes('CHIEU20'), reason === '', now.toISOString());
    }
  });
  test('DP14 [RQ18] Món gợi ý luôn có trên thực đơn và buổi nào cũng có lời chào', () => {
    for (const { drink, greeting } of DAYPARTS) {
      assert.ok(products.some(({ id }) => id === drink));
      assert.ok(greeting.length > 10);
    }
  });
  test('DP15 [RQ18] Khuya không gợi ý món có cà phê', () => {
    const { drink } = daypartOf(at('23:00'));
    assert.equal(products.find(({ id }) => id === drink).category, 'tea');
  });
});
