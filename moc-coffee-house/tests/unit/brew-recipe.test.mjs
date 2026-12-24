import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as fc from 'fast-check';
import { brew, CUBE_EDGE, levelFor, volumeAt } from '../../src/domain/brew/recipe.mjs';
import { products } from '../../src/domain/catalog.mjs';

const LEVELS = ['0', '50', '100'];
const every = products.flatMap(({ id }) =>
  ['M', 'L'].flatMap((size) =>
    LEVELS.flatMap((sugar) => LEVELS.map((ice) => ({ id, size, sugar, ice }))),
  ),
);
const pour = (overrides) => brew({ id: 'coffee', size: 'M', sugar: '50', ice: '0', ...overrides });
const near = (actual, expected, tolerance) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} không gần ${expected}`);

/** Cộng từng lát mỏng, độc lập với công thức khép kín đang được kiểm tra. */
function volumeBySlices({ bottom, top, height }, y, slices = 20_000) {
  const thickness = y / slices;
  let sum = 0;
  for (let index = 0; index < slices; index++) {
    const at = (index + 0.5) * thickness;
    sum += Math.PI * (bottom + ((top - bottom) * at) / height) ** 2 * thickness;
  }
  return sum;
}

describe('Hình học của ly nước', () => {
  test('BR01 [RQ18] Thể tích theo công thức khớp phép cộng từng lát mỏng', () => {
    for (const { vessel, level } of every.map(brew))
      near(volumeAt(vessel, level), volumeBySlices(vessel, level), 0.01);
  });
  test('BR02 [RQ18] Mực nước là hàm ngược của thể tích', () => {
    const { vessel } = pour();
    fc.assert(
      fc.property(fc.double({ min: 0, max: 390, noNaN: true }), (volume) =>
        near(volumeAt(vessel, levelFor(vessel, volume)), volume, 1e-6),
      ),
    );
    near(levelFor(vessel, 0), 0, 1e-12);
  });
  test('BR03 [RQ18] Đá làm nước dâng đúng bằng 91,7% thể tích của nó', () => {
    for (const choice of every) {
      const recipe = brew(choice);
      const cubes = recipe.cubes * CUBE_EDGE ** 3 * 0.917;
      near(volumeAt(recipe.vessel, recipe.level), recipe.liquid + cubes, 0.51);
    }
  });
  test('BR04 [RQ18] Không lựa chọn nào làm tràn ly', () => {
    assert.equal(every.length, 108);
    for (const choice of every) {
      const { level, vessel } = brew(choice);
      assert.ok(level > 1.5 && level < vessel.height, JSON.stringify(choice));
    }
  });
  test('BR05 [RQ18] Số viên đá và lượng nước đúng theo cỡ ly', () => {
    const summary = (choice) => {
      const { liquid, cubes, iceVolume } = pour(choice);
      return [liquid, cubes, iceVolume];
    };
    assert.deepEqual(summary({}), [230, 0, 0]);
    assert.deepEqual(summary({ ice: '50' }), [230, 3, 47]);
    assert.deepEqual(summary({ ice: '100' }), [230, 6, 94]);
    assert.deepEqual(summary({ size: 'L', ice: '50' }), [322, 4, 63]);
    assert.deepEqual(summary({ size: 'L', ice: '100' }), [322, 8, 125]);
  });
  test('BR06 [RQ18] Espresso nóng dùng ly nhỏ, có đá thì đổi ly và hết nóng', () => {
    const hot = pour({ id: 'espresso' });
    const iced = pour({ id: 'espresso', ice: '100' });
    assert.deepEqual([hot.hot, hot.cubes, hot.liquid], [true, 0, 45]);
    assert.deepEqual([iced.hot, iced.cubes, iced.liquid], [false, 3, 45]);
    assert.equal(pour({ id: 'espresso', ice: '50' }).cubes, 2);
    assert.equal(pour({ id: 'espresso', size: 'L' }).liquid, 90);
    assert.ok(hot.vessel.height < iced.vessel.height);
    assert.equal(pour().hot, false);
  });
  test('BR07 [RQ18] Độ ngọt quy về khoảng 0 tới 1', () => {
    assert.deepEqual(
      LEVELS.map((sugar) => pour({ sugar }).sweetness),
      [0, 0.5, 1],
    );
  });
  for (const [id, field, value] of [
    ['BR08', 'size', 'XL'],
    ['BR09', 'sugar', '25'],
    ['BR10', 'ice', 100],
  ])
    test(`${id} [RQ18] Từ chối ${field} không có trên thực đơn`, () => {
      assert.throws(() => pour({ [field]: value }), {
        name: 'RangeError',
        message: 'Tùy chọn thức uống không hợp lệ.',
      });
    });
});
