import { PROMOTIONS, vietnamMinutes } from './promotions.mjs';

const hour = (value) => value * 60;
const { window: teaTime } = PROMOTIONS.find(({ code }) => code === 'CHIEU20');

/** Các buổi trong ngày theo giờ Việt Nam. Mỗi buổi kéo dài tới trước mốc `until`. */
export const DAYPARTS = Object.freeze(
  [
    ['late', hour(5), 'tea', 'Khuya rồi, uống gì nhẹ thôi.'],
    ['morning', hour(11), 'coffee', 'Chào buổi sáng.'],
    ['noon', teaTime.from, 'coldbrew', 'Trưa nắng, làm một ly mát.'],
    ['afternoon', teaTime.until, 'matcha', 'Đang trong giờ CHIEU20: Trà & Matcha giảm 20%.'],
    ['evening', hour(22), 'peach', 'Chào buổi tối.'],
    ['late', hour(24), 'tea', 'Khuya rồi, uống gì nhẹ thôi.'],
  ].map(([id, until, drink, greeting]) => Object.freeze({ id, until, drink, greeting })),
);

/** Buổi hiện tại cùng món Mộc gợi ý; mốc buổi chiều lấy thẳng từ khung giờ của mã CHIEU20. */
export function daypartOf(now) {
  const minutes = vietnamMinutes(now);
  return DAYPARTS.find(({ until }) => minutes < until);
}
