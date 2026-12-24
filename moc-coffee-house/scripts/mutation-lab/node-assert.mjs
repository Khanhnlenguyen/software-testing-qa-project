/**
 * Bản thay thế `node:assert/strict` cho trình duyệt, chỉ gồm các hàm mà bộ kiểm thử dùng.
 * `tests/unit/tools/assert-shim.test.mjs` đối chiếu nó với bản gốc của Node trên dữ liệu ngẫu nhiên.
 */
class AssertionError extends Error {
  constructor(message, actual, expected) {
    super(message);
    this.name = 'AssertionError';
    Object.assign(this, { actual, expected });
  }
}

const isObject = (value) => typeof value === 'object' && value !== null;

export function sameDeep(a, b) {
  if (Object.is(a, b)) return true;
  if (!isObject(a) || !isObject(b)) return false;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (a instanceof Date) return a.getTime() === b.getTime();
  if (a instanceof Set) return a.size === b.size && [...a].every((value) => b.has(value));
  if (a instanceof Map)
    return (
      a.size === b.size && [...a].every(([key, value]) => b.has(key) && sameDeep(value, b.get(key)))
    );
  if (Array.isArray(a) && a.length !== b.length) return false;
  if (a instanceof Error && (a.message !== b.message || a.name !== b.name)) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && sameDeep(a[key], b[key]))
  );
}

export function show(value) {
  if (typeof value === 'string') return `'${value}'`;
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (!isObject(value)) return String(value);
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return Object.prototype.toString.call(value);
  }
}

const fail = (message, actual, expected) => {
  throw new AssertionError(message, actual, expected);
};

function matches(error, expected) {
  if (expected === undefined) return true;
  if (expected instanceof RegExp) return expected.test(String(error));
  if (typeof expected === 'function') {
    if (expected.prototype !== undefined && error instanceof expected) return true;
    return Error.prototype.isPrototypeOf.call(Error, expected) ? false : expected(error) === true;
  }
  return Object.entries(expected).every(([key, value]) =>
    value instanceof RegExp && typeof error[key] === 'string'
      ? value.test(error[key])
      : sameDeep(error[key], value),
  );
}

function checkError(error, expected) {
  if (!matches(error, expected)) fail(`Lỗi ném ra không khớp: ${show(error)}`, error, expected);
}

const assert = {
  ok(value, message) {
    if (!value) fail(message ?? `Giá trị phải đúng, nhận ${show(value)}`, value, true);
  },
  equal(actual, expected) {
    if (!Object.is(actual, expected))
      fail(`Mong đợi ${show(expected)}, nhận ${show(actual)}`, actual, expected);
  },
  notEqual(actual, expected) {
    if (Object.is(actual, expected)) fail(`Phải khác ${show(expected)}`, actual, expected);
  },
  deepEqual(actual, expected) {
    if (!sameDeep(actual, expected))
      fail(`Mong đợi ${show(expected)}, nhận ${show(actual)}`, actual, expected);
  },
  match(actual, pattern) {
    if (!pattern.test(actual)) fail(`${show(actual)} không khớp ${pattern}`, actual, pattern);
  },
  throws(run, expected) {
    let caught;
    try {
      run();
    } catch (error) {
      caught = { error };
    }
    if (!caught) fail('Phải ném lỗi nhưng không ném', undefined, expected);
    checkError(caught.error, expected);
  },
  doesNotThrow(run) {
    run();
  },
  async rejects(promise, expected) {
    let caught;
    try {
      await (typeof promise === 'function' ? promise() : promise);
    } catch (error) {
      caught = { error };
    }
    if (!caught) fail('Phải từ chối nhưng lại hoàn thành', undefined, expected);
    checkError(caught.error, expected);
  },
};
export default assert;
