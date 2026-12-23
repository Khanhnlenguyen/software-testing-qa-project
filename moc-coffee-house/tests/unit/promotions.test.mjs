import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { products } from '../../src/domain/catalog.mjs';
import {
  isOpen,
  minutesToChange,
  PROMOTIONS,
  vietnamMinutes,
} from '../../src/domain/promotions.mjs';
import { calculateCartTotals, quoteCart } from '../../src/domain/shop-logic.mjs';
import { item, pickup } from '../support/fixtures.mjs';

const delivery = { method: 'delivery' };
/** Thời điểm theo giờ Việt Nam, viết dạng "14:00" hoặc "16:59:59.999". */
const at = (clock) => new Date(`2026-12-23T${clock.length === 5 ? `${clock}:00` : clock}+07:00`);
const totals = (items, promo, fulfilment = delivery, now = at('15:00')) =>
  calculateCartTotals(items, products, promo, fulfilment, now);
const quote = (items, promo, fulfilment = delivery, now = at('15:00')) =>
  quoteCart(items, products, promo, fulfilment, now);

const coffee = (qty) => item({ qty });
const matcha = (qty) => item({ id: 'matcha', qty });
const lemonTea = (qty) => item({ id: 'tea', qty });

describe('Mã CHIEU20 theo khung giờ và nhóm món', () => {
  for (const [id, clock, allowed] of [
    ['PM01', '13:59:59.999', false],
    ['PM02', '14:00', true],
    ['PM03', '16:59:59.999', true],
    ['PM04', '17:00', false],
    ['PM05', '00:00', false],
  ])
    test(`${id} [RQ03] CHIEU20 lúc ${clock} ${allowed ? 'được áp dụng' : 'bị từ chối'}`, () => {
      const order = () => totals([matcha(1)], 'CHIEU20', delivery, at(clock));
      if (allowed) assert.equal(order().discount, 11_000);
      else
        assert.throws(order, {
          name: 'BusinessRuleError',
          message: 'CHIEU20 chỉ áp dụng từ 14:00 đến trước 17:00.',
        });
    });
  test('PM06 [RQ03] Khung giờ tính theo giờ Việt Nam dù máy chủ ở múi giờ khác', () => {
    assert.equal(vietnamMinutes(new Date('2026-12-23T07:00:00Z')), 14 * 60);
    assert.equal(vietnamMinutes(new Date('2026-12-23T17:30:00Z')), 30);
  });
  test('PM07 [RQ03] CHIEU20 chỉ giảm trên Trà & Matcha', () => {
    const t = totals([coffee(2), matcha(1)], 'chieu20');
    assert.deepEqual([t.subtotal, t.discount, t.total], [145_000, 11_000, 149_000]);
  });
  test('PM08 [RQ03] CHIEU20 bị từ chối khi giỏ không có Trà & Matcha', () => {
    assert.throws(() => totals([coffee(1)], 'CHIEU20'), {
      message: 'CHIEU20 chỉ áp dụng cho Trà & Matcha.',
    });
  });
  for (const [id, items, base, discount] of [
    ['PM09', [matcha(3), lemonTea(1)], 195_000, 39_000],
    ['PM10', [matcha(2), lemonTea(3)], 200_000, 40_000],
    ['PM11', [matcha(4)], 220_000, 40_000],
  ])
    test(`${id} [RQ03] Tiền trà ${base} đồng được CHIEU20 giảm ${discount} đồng`, () => {
      const t = totals(items, 'CHIEU20');
      assert.deepEqual([t.subtotal, t.discount], [base, discount]);
    });
});

describe('Mã FREESHIP', () => {
  const below = [item({ id: 'peach' }), lemonTea(1)];
  const exact = [coffee(1), item({ id: 'espresso' })];

  test('PM12 [RQ03] Tiền hàng 79.000 đồng chưa đủ điều kiện', () => {
    assert.throws(() => totals(below, 'FREESHIP'), {
      message: 'FREESHIP áp dụng cho đơn từ 80.000 đồng tiền hàng.',
    });
  });
  test('PM13 [RQ03] Đúng 80.000 đồng được miễn phí giao hàng và không giảm tiền hàng', () => {
    const t = totals(exact, 'FREESHIP');
    assert.deepEqual([t.subtotal, t.shipping, t.discount, t.total], [80_000, 0, 0, 80_000]);
  });
  test('PM14 [RQ03] FREESHIP bị từ chối khi nhận tại quầy', () => {
    assert.throws(() => totals(exact, 'FREESHIP', pickup), {
      message: 'FREESHIP chỉ dùng cho hình thức giao hàng.',
    });
  });
});

describe('Báo giá và gợi ý mã trong giỏ', () => {
  test('PM15 [RQ03] Mã hết hiệu lực được nêu lý do và đơn quay về giá thường', () => {
    const q = quote([matcha(1)], 'CHIEU20', delivery, at('17:00'));
    assert.equal(q.promoIssue, 'CHIEU20 chỉ áp dụng từ 14:00 đến trước 17:00.');
    assert.deepEqual([q.promo, q.discount, q.total], ['', 0, 70_000]);
  });
  test('PM16 [RQ03] Gợi ý mã tiết kiệm nhiều nhất cho giỏ hiện tại', () => {
    assert.deepEqual(quote([matcha(3)], '').suggestion, { code: 'CHIEU20', saving: 33_000 });
    assert.deepEqual(quote([matcha(2)], '', delivery, at('09:00')).suggestion, {
      code: 'FREESHIP',
      saving: 15_000,
    });
  });
  test('PM17 [RQ03] Không gợi ý khi đang dùng mã tốt nhất hoặc mã khác chỉ ngang bằng', () => {
    assert.equal(quote([matcha(3)], 'CHIEU20').suggestion, null);
    // 150.000 đồng cà phê: MOC10 và FREESHIP cùng tiết kiệm 15.000 đồng.
    const tie = [item({ id: 'espresso', qty: 3 }), item({ qty: 1 })];
    assert.equal(quote(tie, 'MOC10').subtotal, 150_000);
    assert.equal(quote(tie, 'MOC10').suggestion, null);
    assert.equal(quote(tie, '').suggestion.code, 'MOC10');
    assert.equal(quote(tie, 'FREESHIP').suggestion, null);
  });
  test('PM18 [RQ03] Đơn đã miễn phí giao hàng thì không gợi ý FREESHIP', () => {
    const q = quote([coffee(5)], '', delivery, at('09:00'));
    assert.deepEqual([q.shipping, q.suggestion.code], [0, 'MOC10']);
  });
  test('PM19 [RQ03] Giỏ rỗng không có gợi ý và không báo lỗi', () => {
    const q = quote([], 'FREESHIP');
    assert.deepEqual([q.total, q.suggestion], [0, null]);
  });
  test('PM22 [RQ03] Lời giới thiệu của mỗi mã nêu đúng con số đang áp dụng', () => {
    const clock = (minutes) =>
      `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
    for (const { code, title, summary, rate, cap, window, minSubtotal } of PROMOTIONS) {
      assert.match(title, rate ? new RegExp(`^Giảm ${rate * 100}%`) : /^Miễn phí giao hàng/, code);
      const facts = [
        rate && `${rate * 100}%`,
        cap && `${cap.toLocaleString('vi-VN')} đồng`,
        minSubtotal && `${minSubtotal.toLocaleString('vi-VN')} đồng`,
        window && `từ ${clock(window.from)} đến trước ${clock(window.until)}`,
      ].filter(Boolean);
      for (const fact of facts) assert.ok(summary.includes(fact), `${code} thiếu "${fact}"`);
    }
  });
  test('PM20 [RQ03] Đếm ngược đúng tới lần đóng và lần mở kế tiếp', () => {
    const { window } = PROMOTIONS.find((promotion) => promotion.code === 'CHIEU20');
    assert.deepEqual(
      [isOpen(window, at('16:30')), minutesToChange(window, at('16:30'))],
      [true, 30],
    );
    assert.deepEqual(
      [isOpen(window, at('13:15')), minutesToChange(window, at('13:15'))],
      [false, 45],
    );
    assert.equal(minutesToChange(window, at('17:00')), 21 * 60);
  });
});

/**
 * Cách tính độc lập: viết lại quy tắc bằng công thức khác, không gọi vào mã đang kiểm thử.
 * Trả về null khi mã phải bị từ chối.
 */
function oracle({ coffeeQty, teaQty, promo, method, hour }) {
  const tea = teaQty * 55_000;
  const subtotal = coffeeQty * 45_000 + tea;
  let shipping = method === 'delivery' && subtotal > 0 && subtotal < 200_000 ? 15_000 : 0;
  let discount = 0;
  if (promo === 'MOC10') discount = subtotal > 300_000 ? 30_000 : subtotal / 10;
  if (promo === 'CHIEU20') {
    if (![14, 15, 16].includes(hour) || tea === 0) return null;
    discount = tea > 200_000 ? 40_000 : tea / 5;
  }
  if (promo === 'FREESHIP') {
    if (method === 'pickup' || subtotal < 80_000) return null;
    shipping = 0;
  }
  return { discount, shipping, total: subtotal - discount + shipping };
}

test('PM21 [RQ03] Mọi tổ hợp mã, hình thức, giờ và giỏ hàng khớp cách tính độc lập', () => {
  let accepted = 0;
  let refused = 0;
  for (const promo of ['', ...PROMOTIONS.map((promotion) => promotion.code)])
    for (const method of ['delivery', 'pickup'])
      for (const hour of [0, 13, 14, 16, 17, 23])
        for (let coffeeQty = 0; coffeeQty <= 8; coffeeQty++)
          for (let teaQty = 0; teaQty <= 5; teaQty++) {
            if (coffeeQty + teaQty === 0) continue;
            const items = [
              ...(coffeeQty ? [coffee(coffeeQty)] : []),
              ...(teaQty ? [matcha(teaQty)] : []),
            ];
            const now = at(`${String(hour).padStart(2, '0')}:30`);
            const fulfilment = method === 'pickup' ? pickup : delivery;
            const expected = oracle({ coffeeQty, teaQty, promo, method, hour });
            const label = JSON.stringify({ promo, method, hour, coffeeQty, teaQty });
            if (expected) {
              const { discount, shipping, total } = totals(items, promo, fulfilment, now);
              assert.deepEqual({ discount, shipping, total }, expected, label);
              accepted++;
            } else {
              assert.throws(() => totals(items, promo, fulfilment, now), undefined, label);
              refused++;
            }
          }
  assert.equal(accepted + refused, 4 * 2 * 6 * 53);
  assert.ok(accepted > 1000 && refused > 400);
});
