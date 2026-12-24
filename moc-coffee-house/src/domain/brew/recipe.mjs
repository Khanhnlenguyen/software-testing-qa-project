/**
 * Công thức hình học của một ly nước, đơn vị xentimét và mililít.
 * Mực nước không vẽ ước lượng: nó được giải ngược từ thể tích nước và phần đá chìm.
 */
import { RULES } from '../rules.mjs';

/** Đá nhẹ hơn nước nên chỉ chìm 91,7% thể tích (0,917 g/cm³ so với 1 g/cm³). */
export const ICE_SUBMERGED = 0.917;
export const CUBE_EDGE = 2.5;
const CUBE_VOLUME = CUBE_EDGE ** 3;

/** Lòng ly là hình nón cụt: bán kính đáy, bán kính miệng, chiều cao. */
const VESSELS = Object.freeze({
  tumblerM: Object.freeze({ bottom: 2.9, top: 3.75, height: 11.4 }),
  tumblerL: Object.freeze({ bottom: 3.05, top: 4.05, height: 13.6 }),
  rocks: Object.freeze({ bottom: 3.1, top: 3.6, height: 7.6 }),
  shot: Object.freeze({ bottom: 2.2, top: 2.9, height: 5.4 }),
});

const CUBES = Object.freeze({
  tumblerM: Object.freeze({ 0: 0, 50: 3, 100: 6 }),
  tumblerL: Object.freeze({ 0: 0, 50: 4, 100: 8 }),
  rocks: Object.freeze({ 50: 2, 100: 3 }),
  shot: Object.freeze({ 0: 0 }),
});

const slope = ({ bottom, top, height }) => (top - bottom) / height;

/** Thể tích từ đáy lòng ly lên tới độ cao `y`. */
export function volumeAt(vessel, y) {
  const k = slope(vessel);
  return (Math.PI * ((vessel.bottom + k * y) ** 3 - vessel.bottom ** 3)) / (3 * k);
}

/** Hàm ngược của `volumeAt`: đổ `volume` vào ly thì mực nước cao bao nhiêu. */
export function levelFor(vessel, volume) {
  const k = slope(vessel);
  return (Math.cbrt((3 * k * volume) / Math.PI + vessel.bottom ** 3) - vessel.bottom) / k;
}

function vesselFor(id, size, ice) {
  if (id !== 'espresso') return `tumbler${size}`;
  return ice === '0' ? 'shot' : 'rocks';
}

/** Tính ly, số viên đá và mực nước cho một lựa chọn hợp lệ của khách. */
export function brew({ id, size, sugar, ice }) {
  if (!RULES.sizes.includes(size) || !RULES.levels.includes(sugar) || !RULES.levels.includes(ice))
    throw new RangeError('Tùy chọn thức uống không hợp lệ.');
  const name = vesselFor(id, size, ice);
  const vessel = VESSELS[name];
  const cubes = CUBES[name][ice];
  const espresso = id === 'espresso';
  const liquid = (espresso ? 45 : 230) * (size === 'L' ? (espresso ? 2 : 1.4) : 1);
  const iceVolume = cubes * CUBE_VOLUME;
  return {
    vessel,
    cubes,
    liquid: Math.round(liquid),
    iceVolume: Math.round(iceVolume),
    level: levelFor(vessel, liquid + iceVolume * ICE_SUBMERGED),
    hot: ice === '0' && espresso,
    sweetness: Number(sugar) / 100,
  };
}
