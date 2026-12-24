/** Bản thay thế `node:test` cho trình duyệt: chỉ gom ca kiểm thử, việc chạy do worker quyết định. */
export const registry = [];
const suites = [];

export function describe(name, define) {
  suites.push(name);
  define();
  suites.pop();
}

export function test(title, run) {
  registry.push({ suite: suites.join(' / '), title, run });
}
