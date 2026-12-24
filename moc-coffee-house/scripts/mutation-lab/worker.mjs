/**
 * Chạy bộ kiểm thử thật của dự án trong Web Worker, trên mã nguồn đã được Stryker cấy sẵn mọi
 * đột biến. Mỗi đột biến là một công tắc; `__stryker__.activeMutant` cho biết công tắc nào bật.
 */
import { registry } from 'node:test';

const control = globalThis.__stryker__;
const HIT_FACTOR = 100;
const post = (message) => globalThis.postMessage(message);

/** Chạy một ca, trả về thông báo lỗi hoặc `null` nếu ca đạt. */
async function runOne(index) {
  try {
    await registry[index].run();
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

async function baseline() {
  const covered = {};
  let failed = 0;
  for (let index = 0; index < registry.length; index++) {
    control.currentTestId = String(index);
    const begin = performance.now();
    const message = await runOne(index);
    if (message !== null) failed++;
    post({ type: 'test', index, message, ms: performance.now() - begin });
  }
  control.currentTestId = undefined;
  const { static: atLoad = {}, perTest = {} } = control.mutantCoverage ?? {};
  for (const [index, hits] of Object.entries(perTest))
    for (const [mutant, count] of Object.entries(hits)) {
      covered[mutant] ??= { tests: [], hits: 0 };
      covered[mutant].tests.push(Number(index));
      covered[mutant].hits += count;
    }
  // Từ đây không cần ghi độ phủ nữa.
  control.mutantCoverage = undefined;
  post({ type: 'baseline', failed, covered, atLoad: Object.keys(atLoad) });
}

/** Bật một đột biến rồi chạy các ca đi qua nó. `all` là chạy hết thay vì dừng ở ca trượt đầu tiên. */
async function tryMutant({ id, tests, hits, all }) {
  control.activeMutant = id;
  control.hitCount = 0;
  control.hitLimit = Math.max(1, hits) * HIT_FACTOR;
  const failures = [];
  const begin = performance.now();
  for (const index of tests) {
    const message = await runOne(index);
    if (message === null) continue;
    failures.push({ index, message });
    if (!all) break;
  }
  control.activeMutant = undefined;
  control.hitCount = undefined;
  post({ type: 'mutant', id, failures, ran: tests.length, ms: performance.now() - begin });
}

globalThis.onmessage = ({ data }) => (data.type === 'baseline' ? baseline() : tryMutant(data));
post({ type: 'ready', tests: registry.map(({ suite, title }) => ({ suite, title })) });
