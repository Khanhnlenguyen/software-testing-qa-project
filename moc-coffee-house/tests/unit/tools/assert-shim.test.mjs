import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as fc from 'fast-check';
import shim, { show } from '../../../scripts/mutation-lab/node-assert.mjs';

const outcome = (run) => {
  try {
    run();
    return 'đạt';
  } catch (error) {
    return error.name === 'AssertionError' ? 'trượt' : `lỗi khác: ${error.message}`;
  }
};
const agree = (method, ...input) =>
  assert.equal(
    outcome(() => shim[method](...input)),
    outcome(() => assert[method](...input)),
    `${method}(${input.map(show).join(', ')})`,
  );
const leaf = fc.oneof(
  fc.integer({ min: -2, max: 2 }),
  fc.constantFrom('', 'a', 'b', null, undefined, true, false, NaN, 0, -0),
);
const value = fc.oneof(
  { depthSize: 'small' },
  leaf,
  fc.array(leaf, { maxLength: 3 }),
  fc.dictionary(fc.constantFrom('x', 'y'), leaf, { noNullPrototype: true }),
  fc.array(fc.dictionary(fc.constantFrom('x', 'y'), leaf, { noNullPrototype: true }), {
    maxLength: 2,
  }),
);

describe('Hàm assert dùng trong trình duyệt khớp với bản gốc của Node', () => {
  test('ML01 [RQ19] So sánh sâu cho cùng kết luận trên 3.000 cặp ngẫu nhiên', () => {
    fc.assert(
      fc.property(value, value, (a, b) => {
        for (const method of ['deepEqual', 'equal', 'notEqual']) agree(method, a, b);
        agree('deepEqual', a, structuredClone(a));
      }),
      { numRuns: 3000 },
    );
  });
  test('ML02 [RQ19] Các kiểu đặc biệt cũng được so sánh đúng', () => {
    const samples = [
      new Date(0),
      new Date(1),
      new Set([1, 2]),
      new Set([2, 1]),
      new Set([1]),
      new Map([['a', { x: 1 }]]),
      new Map([['a', { x: 2 }]]),
      new TypeError('a'),
      new Error('a'),
      new Error('b'),
      Object.create(null),
      {},
      [],
    ];
    for (const a of samples) for (const b of samples) agree('deepEqual', a, b);
  });
  test('ML03 [RQ19] throws nhận lớp lỗi, biểu thức và đối tượng mô tả như bản gốc', () => {
    const boom = () => {
      throw new RangeError('quá 10 ly');
    };
    for (const expected of [
      undefined,
      RangeError,
      Error,
      TypeError,
      /10 ly/,
      /20 ly/,
      { name: 'RangeError' },
      { name: 'TypeError' },
      { message: 'quá 10 ly' },
      { message: /10/ },
      { message: /20/ },
    ]) {
      const threw = (library) => {
        try {
          library.throws(boom, expected);
          return false;
        } catch {
          return true;
        }
      };
      assert.equal(threw(shim), threw(assert), show(expected));
    }
    assert.throws(() => shim.throws(() => 1), { name: 'AssertionError' });
  });
  test('ML04 [RQ19] rejects chấp nhận cả promise lẫn hàm bất đồng bộ', async () => {
    const fail = async () => {
      throw new TypeError('hỏng');
    };
    await shim.rejects(fail(), { message: 'hỏng' });
    await shim.rejects(fail, TypeError);
    await assert.rejects(shim.rejects(fail, RangeError), { name: 'AssertionError' });
    await assert.rejects(
      shim.rejects(async () => 1),
      { name: 'AssertionError' },
    );
  });
  test('ML05 [RQ19] ok, match và doesNotThrow giữ nguyên ý nghĩa', () => {
    for (const input of [0, 1, '', 'a', null, NaN, []]) agree('ok', input);
    for (const text of ['abc', 'xyz']) agree('match', text, /b/);
    assert.doesNotThrow(() => shim.doesNotThrow(() => 1));
    assert.throws(() =>
      shim.doesNotThrow(() => {
        throw new Error('x');
      }),
    );
  });
});
