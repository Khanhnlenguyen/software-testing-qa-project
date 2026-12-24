/**
 * Đá nổi trong ly. Mỗi viên được xem là một khối cầu cùng thể tích khi va chạm, còn lực nổi
 * tính theo phần chìm của khối cầu đó. Bước thời gian cố định nên cùng đầu vào luôn cho cùng kết quả.
 */
import { CUBE_EDGE, ICE_SUBMERGED } from './recipe.mjs';

export const ICE_RADIUS = CUBE_EDGE * Math.cbrt(3 / (4 * Math.PI));
/** Các viên đá thật xếp lọt vào nhau, nên khoảng cách va chạm nhỏ hơn đường kính khối cầu. */
const CONTACT = ICE_RADIUS * 1.72;
const WALL_GAP = ICE_RADIUS * 0.98;
const GRAVITY = 160;
const WATER_DRAG = 5.5;
const AIR_DRAG = 0.2;
export const STEP = 1 / 120;
const SOLVER_PASSES = 6;

function mulberry(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tỉ lệ thể tích khối cầu nằm dưới mặt nước. */
export function submergedFraction(y, level) {
  const depth = Math.min(2 * ICE_RADIUS, Math.max(0, level - (y - ICE_RADIUS)));
  return (depth * depth * (3 * ICE_RADIUS - depth)) / (4 * ICE_RADIUS ** 3);
}

/** Thả `count` viên đá từ phía trên miệng ly. */
export function createIce(count, vessel, seed = 7) {
  const random = mulberry(seed);
  return Array.from({ length: count }, (_, index) => {
    const angle = index * 2.4 + random();
    const reach = (vessel.top - WALL_GAP) * (0.25 + 0.6 * random());
    return {
      x: Math.cos(angle) * reach,
      y: vessel.height + 1.5 + index * 2.6,
      z: Math.sin(angle) * reach,
      vx: 0,
      vy: 0,
      vz: 0,
      turn: [random() * 6.283, random() * 6.283, random() * 6.283],
      spin: [random() - 0.5, random() - 0.5, random() - 0.5].map((value) => value * 5),
    };
  });
}

function push(body, dx, dy, dz) {
  body.x += dx;
  body.y += dy;
  body.z += dz;
}

function separate(cubes) {
  for (let i = 0; i < cubes.length; i++)
    for (let j = i + 1; j < cubes.length; j++) {
      const [a, b] = [cubes[i], cubes[j]];
      const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
      const distance = Math.hypot(dx, dy, dz) || 1e-6;
      const overlap = CONTACT - distance;
      if (overlap <= 0) continue;
      const share = overlap / 2 / distance;
      push(a, -dx * share, -dy * share, -dz * share);
      push(b, dx * share, dy * share, dz * share);
    }
}

function contain(body, vessel) {
  body.y = Math.max(ICE_RADIUS * 0.8, body.y);
  const clamped = Math.min(body.y, vessel.height);
  const wall = vessel.bottom + ((vessel.top - vessel.bottom) * clamped) / vessel.height - WALL_GAP;
  const distance = Math.hypot(body.x, body.z);
  if (distance <= wall) return;
  body.x *= wall / distance;
  body.z *= wall / distance;
}

/**
 * Tiến một bước `STEP` giây. `swirl` là vận tốc xoáy của nước quanh trục ly (vòng/giây × 2π).
 * Vị trí được chỉnh trước rồi vận tốc suy ra từ vị trí, nên hệ không thể tự sinh năng lượng.
 */
export function stepIce(cubes, { vessel, level, swirl = 0 }) {
  const before = cubes.map(({ x, y, z }) => [x, y, z]);
  for (const body of cubes) {
    const wet = submergedFraction(body.y, level);
    const drag = Math.exp(-(AIR_DRAG + WATER_DRAG * wet) * STEP);
    const flow = swirl * wet * Math.min(1, WATER_DRAG * STEP);
    body.vy += GRAVITY * (wet / ICE_SUBMERGED - 1) * STEP;
    body.vx = body.vx * drag - body.z * flow;
    body.vy *= drag;
    body.vz = body.vz * drag + body.x * flow;
    push(body, body.vx * STEP, body.vy * STEP, body.vz * STEP);
    for (let axis = 0; axis < 3; axis++) {
      body.spin[axis] *= Math.exp(-(0.1 + 1.6 * wet) * STEP);
      body.turn[axis] += (body.spin[axis] + (axis === 1 ? swirl * 0.6 : 0)) * STEP;
    }
  }
  for (let pass = 0; pass < SOLVER_PASSES; pass++) {
    separate(cubes);
    for (const body of cubes) contain(body, vessel);
  }
  cubes.forEach((body, index) => {
    const [x, y, z] = before[index];
    body.vx = (body.x - x) / STEP;
    body.vy = (body.y - y) / STEP;
    body.vz = (body.z - z) / STEP;
  });
  return cubes;
}

const CALM_SPEED = 0.05;
const CALM_STEPS = 30;

/**
 * Chạy tới khi đá đứng yên; dùng để vẽ một khung hình tĩnh. Phải yên liên tục một phần tư giây,
 * vì ở đỉnh mỗi nhịp bập bềnh vận tốc cũng bằng 0 trong chốc lát.
 */
export function settleIce(cubes, world, maximumSeconds = 12) {
  let calm = 0;
  for (let step = 0; step < maximumSeconds / STEP && calm < CALM_STEPS; step++) {
    stepIce(cubes, world);
    const still = cubes.every(({ vx, vy, vz }) => Math.hypot(vx, vy, vz) < CALM_SPEED);
    calm = still ? calm + 1 : 0;
  }
  return cubes;
}
