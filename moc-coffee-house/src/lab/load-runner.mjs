import { fork } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const worker = path.join(path.dirname(fileURLToPath(import.meta.url)), 'load-worker.mjs');
export const LOAD_LEVELS = Object.freeze([1, 10, 30]);
const RESULT_FILE = /^load-(1|10|30)-\d+\.json$/;

/** Điều phối một kịch bản tải tại một thời điểm và lưu kết quả từng lượt thành JSON. */
export function createLoadRunner({ resultsDir, requests = 300 }) {
  fs.mkdirSync(resultsDir, { recursive: true });
  let job = null;
  let child = null;

  return {
    get running() {
      return job?.status === 'running';
    },
    current: () => job ?? { status: 'idle' },
    start(port, users) {
      const id = Date.now().toString();
      job = { id, users, status: 'running', startedAt: new Date().toISOString() };
      const own = fork(worker, [String(port), String(users), String(requests)], {
        stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
      });
      child = own;
      own.on('message', (data) => {
        job = { ...job, status: 'complete', ...data };
        const file = path.join(resultsDir, `load-${users}-${id}.json`);
        fs.writeFileSync(file, JSON.stringify(job, null, 2));
      });
      own.on('exit', (code) => {
        // Lượt sau có thể đã bắt đầu trước khi tiến trình này thoát hẳn; đừng động vào lượt đó.
        if (child !== own) return;
        if (job.status === 'running') job = { ...job, status: 'error', code };
        child = null;
      });
      return job;
    },
    results: () =>
      fs
        .readdirSync(resultsDir)
        .filter((name) => RESULT_FILE.test(name))
        .map((name) => JSON.parse(fs.readFileSync(path.join(resultsDir, name), 'utf8'))),
    stop: () => child?.kill(),
  };
}
