import { BusinessRuleError } from './errors.mjs';

const VIETNAM_OFFSET_MINUTES = 7 * 60;
const MINUTES_PER_DAY = 24 * 60;

/**
 * Mỗi ưu đãi là một dòng dữ liệu. Thêm mã mới không cần sửa công thức tính tiền.
 * Khung giờ tính theo giờ Việt Nam, gồm phút bắt đầu và không gồm phút kết thúc.
 */
export const PROMOTIONS = Object.freeze([
  Object.freeze({
    code: 'MOC10',
    title: 'Giảm 10% tiền hàng',
    summary: 'Giảm 10% tiền hàng, tối đa 30.000 đồng.',
    rate: 0.1,
    cap: 30_000,
  }),
  Object.freeze({
    code: 'CHIEU20',
    title: 'Giảm 20% Trà & Matcha buổi chiều',
    summary: 'Giảm 20% cho Trà & Matcha từ 14:00 đến trước 17:00, tối đa 40.000 đồng.',
    rate: 0.2,
    cap: 40_000,
    category: 'tea',
    window: Object.freeze({ from: 14 * 60, until: 17 * 60 }),
  }),
  Object.freeze({
    code: 'FREESHIP',
    title: 'Miễn phí giao hàng',
    summary: 'Miễn phí giao hàng cho đơn từ 80.000 đồng tiền hàng.',
    freeShipping: true,
    minSubtotal: 80_000,
  }),
]);

/** Số phút tính từ nửa đêm theo giờ Việt Nam, không phụ thuộc múi giờ của máy đang chạy. */
export function vietnamMinutes(now) {
  const utc = now.getUTCHours() * 60 + now.getUTCMinutes();
  return (utc + VIETNAM_OFFSET_MINUTES) % MINUTES_PER_DAY;
}

export function isOpen({ from, until }, now) {
  const minutes = vietnamMinutes(now);
  return minutes >= from && minutes < until;
}

/** Số phút còn lại đến lần đóng (nếu đang mở) hoặc lần mở kế tiếp của khung giờ. */
export function minutesToChange({ from, until }, now) {
  const minutes = vietnamMinutes(now);
  const target = isOpen({ from, until }, now) ? until : from;
  return (target - minutes + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

export function normalizePromo(promo = '') {
  if (typeof promo !== 'string') throw new BusinessRuleError('Mã ưu đãi không hợp lệ.');
  const code = promo.trim().toUpperCase();
  if (code && !PROMOTIONS.some((promotion) => promotion.code === code))
    throw new BusinessRuleError('Mã ưu đãi không hợp lệ.');
  return code;
}

const accept = (effect) => ({ reason: '', discount: 0, freeShipping: false, ...effect });
const refuse = (reason) => ({ reason, discount: 0, freeShipping: false });

/**
 * Xét một mã với giỏ hàng cụ thể.
 * `reason` rỗng nghĩa là mã dùng được.
 * `lines` là các dòng đã tính giá và có `category`; `now` là thời điểm đặt đơn.
 */
export function evaluatePromotion(code, { lines, subtotal, method, now }) {
  if (!code) return accept({});
  const promotion = PROMOTIONS.find((candidate) => candidate.code === code);

  if (promotion.freeShipping) {
    if (method === 'pickup') return refuse('FREESHIP chỉ dùng cho hình thức giao hàng.');
    if (subtotal < promotion.minSubtotal)
      return refuse('FREESHIP áp dụng cho đơn từ 80.000 đồng tiền hàng.');
    return accept({ freeShipping: true });
  }

  if (promotion.window && !isOpen(promotion.window, now))
    return refuse('CHIEU20 chỉ áp dụng từ 14:00 đến trước 17:00.');
  const base = lines
    .filter((line) => !promotion.category || line.category === promotion.category)
    .reduce((sum, line) => sum + line.lineTotal, 0);
  if (promotion.category && base === 0) return refuse('CHIEU20 chỉ áp dụng cho Trà & Matcha.');
  return accept({ discount: Math.min(Math.round(base * promotion.rate), promotion.cap) });
}

/** Mã giúp khách tiết kiệm nhiều nhất với giỏ hiện tại, hoặc null nếu không mã nào có lợi. */
export function bestPromotion({ lines, subtotal, method, now, shippingFee }) {
  let best = null;
  for (const { code } of PROMOTIONS) {
    const result = evaluatePromotion(code, { lines, subtotal, method, now });
    const saving = result.discount + (result.freeShipping ? shippingFee : 0);
    if (saving > (best?.saving ?? 0)) best = { code, saving };
  }
  return best;
}
