import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as fc from 'fast-check';
import { quantile } from '../../src/domain/stats.mjs';

const hundred = Array.from({ length: 100 }, (_, index) => 100 - index);

describe('Phân vị', () => {
  test('SS01 [RQ16] P95 của 100 mẫu là mẫu nhỏ thứ 95, không phụ thuộc thứ tự đo', () => {
    assert.equal(quantile(hundred, 0.95), 95);
    assert.equal(quantile(hundred, 0.5), 50);
    assert.equal(quantile(hundred, 1), 100);
  });
  test('SS02 [RQ16] Không làm đổi thứ tự mảng đầu vào', () => {
    const samples = [3, 1, 2];
    assert.equal(quantile(samples, 0.5), 2);
    assert.deepEqual(samples, [3, 1, 2]);
  });
  test('SS03 [RQ16] So sánh theo giá trị số, không theo chữ', () => {
    assert.equal(quantile([10, 9, 100], 0.34), 10);
  });
  test('SS04 [RQ16] Ít nhất tỉ lệ yêu cầu số mẫu không vượt quá phân vị', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer(), { minLength: 1, maxLength: 60 }),
        fc.integer({ min: 1, max: 100 }),
        (samples, rank) => {
          const value = quantile(samples, rank / 100);
          assert.ok(samples.includes(value));
          const below = samples.filter((sample) => sample <= value).length;
          assert.ok(below >= (samples.length * rank) / 100 - 1e-9);
        },
      ),
    );
  });
  test('SS05 [RQ16] Từ chối mảng rỗng và phân vị ngoài khoảng', () => {
    assert.throws(() => quantile([], 0.5), { message: 'Cần ít nhất một mẫu đo.' });
    for (const share of [0, -0.1, 1.01, NaN])
      assert.throws(() => quantile([1], share), {
        message: 'Phân vị phải lớn hơn 0 và không quá 1.',
      });
  });
});
