import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as fc from 'fast-check';
import {
  createIce,
  ICE_RADIUS,
  settleIce,
  STEP,
  stepIce,
  submergedFraction,
} from '../../src/domain/brew/physics.mjs';
import { brew } from '../../src/domain/brew/recipe.mjs';

const world = (overrides = {}) =>
  brew({ id: 'coffee', size: 'M', sugar: '50', ice: '100', ...overrides });
const speed = ({ vx, vy, vz }) => Math.hypot(vx, vy, vz);
const run = (cubes, scene, seconds) => {
  for (let step = 0; step < seconds / STEP; step++) stepIce(cubes, scene);
  return cubes;
};
const radiusAt = ({ bottom, top, height }, y) => bottom + ((top - bottom) * y) / height;

describe('Đá nổi trong ly', () => {
  test('BR11 [RQ18] Phần chìm bằng 0 khi ở trên mặt nước, một nửa khi tâm ngang mặt, 1 khi ngập', () => {
    assert.equal(submergedFraction(10 + ICE_RADIUS, 10), 0);
    assert.ok(Math.abs(submergedFraction(10, 10) - 0.5) < 1e-12);
    assert.ok(Math.abs(submergedFraction(10 - ICE_RADIUS, 10) - 1) < 1e-12);
    assert.ok(Math.abs(submergedFraction(2, 10) - 1) < 1e-12);
  });
  test('BR12 [RQ18] Một viên đá thả tự do nổi với đúng 91,7% thể tích chìm', () => {
    const scene = world();
    const [cube] = settleIce(createIce(1, scene.vessel), scene);
    assert.ok(Math.abs(submergedFraction(cube.y, scene.level) - 0.917) < 0.01);
  });
  test('BR13 [RQ18] Cùng hạt giống cho cùng chuyển động, khác hạt giống thì khác', () => {
    const scene = world();
    const trace = (seed) =>
      run(createIce(6, scene.vessel, seed), scene, 1).map(({ x, y }) => [x, y]);
    assert.deepEqual(trace(3), trace(3));
    assert.notDeepEqual(trace(3), trace(4));
  });
  test('BR14 [RQ18] Đá không bao giờ xuyên thành ly hay đáy ly, kể cả khi khuấy mạnh', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1e6 }),
        fc.constantFrom('M', 'L'),
        fc.double({ min: -12, max: 12, noNaN: true }),
        (seed, size, swirl) => {
          const scene = { ...world({ size }), swirl };
          const cubes = createIce(scene.cubes, scene.vessel, seed);
          for (let step = 0; step < 240; step++) {
            stepIce(cubes, scene);
            for (const { x, y, z } of cubes) {
              const limit =
                radiusAt(scene.vessel, Math.min(y, scene.vessel.height)) - ICE_RADIUS * 0.98;
              assert.ok(Math.hypot(x, z) <= limit + 1e-9);
              assert.ok(y >= ICE_RADIUS * 0.8 - 1e-9);
            }
          }
        },
      ),
      { numRuns: 25 },
    );
  });
  test('BR15 [RQ18] Hệ tự lắng xuống và các viên không chồng lên nhau', () => {
    for (const size of ['M', 'L']) {
      const scene = world({ size });
      const cubes = run(createIce(scene.cubes, scene.vessel), scene, 10);
      assert.ok(Math.max(...cubes.map(speed)) < 0.5);
      for (const [index, a] of cubes.entries())
        for (const b of cubes.slice(index + 1))
          assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > ICE_RADIUS * 1.5);
    }
  });
  test('BR16 [RQ18] Khuấy làm đá quay quanh trục theo đúng chiều', () => {
    const scene = world({ ice: '50' });
    const cubes = settleIce(createIce(scene.cubes, scene.vessel), scene);
    const turning = (swirl) =>
      run(structuredClone(cubes), { ...scene, swirl }, 0.5).reduce(
        (sum, { x, z, vx, vz }) => sum + x * vz - z * vx,
        0,
      );
    assert.ok(turning(6) > 1);
    assert.ok(turning(-6) < -1);
  });
  test('BR17 [RQ18] Ly không đá không gây lỗi', () => {
    const scene = world({ ice: '0' });
    assert.deepEqual(settleIce(createIce(0, scene.vessel), scene), []);
  });
});
