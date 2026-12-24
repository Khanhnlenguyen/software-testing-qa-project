/** Điều khiển worker chạy bộ kiểm thử. Trang chỉ gọi các hàm ở đây, không nói chuyện trực tiếp với worker. */
const SUITE = '/js/mutation-suite.js';
/** Đột biến có thể tạo vòng lặp vô hạn; quá mức này thì hủy worker và coi như đã phát hiện. */
const LIMIT_MS = 5000;

function open(mutant) {
  const worker = new Worker(mutant === undefined ? SUITE : `${SUITE}?mutant=${mutant}`);
  const waiting = new Map();
  worker.onmessage = ({ data }) => {
    waiting.get(data.type)?.resolve(data);
    if (data.type !== 'test') waiting.delete(data.type);
  };
  worker.onerror = (event) => {
    event.preventDefault();
    for (const { reject } of waiting.values()) reject(new Error(event.message));
  };
  const next = (type) =>
    new Promise((resolve, reject) => {
      waiting.set(type, { resolve, reject });
    });
  return { worker, next, listen: (type, resolve) => waiting.set(type, { resolve, reject() {} }) };
}

export async function createLab() {
  let session = open();
  const { tests } = await session.next('ready');
  let coverage = null;

  async function restart() {
    session.worker.terminate();
    session = open();
    await session.next('ready');
  }

  function within(promise) {
    let timer;
    const limit = new Promise((resolve) => {
      timer = setTimeout(() => resolve({ timeout: true, failures: [], ran: 0 }), LIMIT_MS);
    });
    return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
  }

  /** Đột biến nằm ở phần mã chạy khi nạp mô-đun, nên phải mở worker mới với công tắc bật sẵn. */
  async function runAtLoad(id, all) {
    const fresh = open(id);
    try {
      await fresh.next('ready');
      const reply = fresh.next('mutant');
      fresh.worker.postMessage({
        type: 'mutant',
        id,
        tests: tests.map((_, index) => index),
        hits: 1e6,
        all,
      });
      return await within(reply);
    } catch (error) {
      return { failures: [], ran: tests.length, crash: error.message };
    } finally {
      fresh.worker.terminate();
    }
  }

  return {
    tests,
    /** Chạy trên mã gốc. `onTest` nhận từng ca ngay khi có kết quả. */
    async baseline(onTest = () => {}) {
      if (coverage) await restart();
      session.listen('test', onTest);
      const reply = session.next('baseline');
      session.worker.postMessage({ type: 'baseline' });
      const { covered, atLoad, failed } = await reply;
      coverage = { covered, atLoad: new Set(atLoad) };
      return { failed };
    },
    /** Trả về `{ killed, failures, ran }`; `failures` gồm chỉ số ca và thông báo của ca trượt. */
    async tryMutant(id, { all = false } = {}) {
      const known = coverage.covered[id];
      let result = { failures: [], ran: 0 };
      if (coverage.atLoad.has(id)) result = await runAtLoad(id, all);
      else if (known) {
        const reply = session.next('mutant');
        session.worker.postMessage({ type: 'mutant', id, ...known, all });
        result = await within(reply);
        if (result.timeout) await restart();
      }
      const killed = result.failures.length > 0 || !!result.timeout || !!result.crash;
      return { ...result, killed };
    },
  };
}
