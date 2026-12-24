/**
 * Chạy 9 lượt đo tải: 1, 10, 30 luồng, mỗi mức 3 lượt.
 *   node tests/load/run-load-series.mjs [--out <thư mục>] [--requests <số>]
 * Mã thoát khác 0 khi có yêu cầu lỗi hoặc P95 vượt ngưỡng MAX_P95_MS (mặc định 1000).
 */
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createApp } from '../../src/app.mjs';
import { LOAD_LEVELS } from '../../src/lab/load-runner.mjs';

const REPEATS = 3;
const maxP95 = Number(process.env.MAX_P95_MS || 1000);
const { values } = parseArgs({
  options: { out: { type: 'string' }, requests: { type: 'string', default: '300' } },
});
const outDir = path.resolve(
  values.out ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '../../results/load'),
);
const requests = Number(values.requests);

const server = createApp({ resultsDir: outDir, loadRequests: requests });
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const getJson = async (pathname) => (await fetch(base + pathname)).json();

async function runOnce(users) {
  const response = await fetch(`${base}/api/load`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ users }),
  });
  if (response.status !== 202) throw new Error(`Không khởi động được: HTTP ${response.status}`);
  let job;
  do {
    await sleep(100);
    job = await getJson('/api/load');
  } while (job.status === 'running');
  if (job.status !== 'complete')
    throw new Error(`Lượt đo ${users} luồng không hoàn tất: ${JSON.stringify(job)}`);
  return job;
}

const startedAt = new Date().toISOString();
const environment = await getJson('/api/health');
const runs = [];
for (let repeat = 1; repeat <= REPEATS; repeat++)
  for (const users of LOAD_LEVELS) runs.push({ ...(await runOnce(users)), repeat });
server.close();
server.closeAllConnections();

const sum = (rows, field) => rows.reduce((total, row) => total + row[field], 0);
const summary = LOAD_LEVELS.map((users) => {
  const group = runs.filter((run) => run.users === users);
  const times = group.flatMap((run) => run.samples.map(({ ms }) => ms)).sort((a, b) => a - b);
  return {
    users,
    repetitions: REPEATS,
    total: sum(group, 'total'),
    passed: sum(group, 'passed'),
    failed: sum(group, 'failed'),
    averageMeanMs: sum(group, 'meanMs') / REPEATS,
    pooledP95Ms: times[Math.ceil(times.length * 0.95) - 1],
    aggregateRequestsPerSecond: sum(group, 'total') / (sum(group, 'durationMs') / 1000),
  };
});

fs.writeFileSync(
  path.join(outDir, 'load-series.json'),
  JSON.stringify(
    { startedAt, endedAt: new Date().toISOString(), environment, summary, runs },
    null,
    2,
  ),
);
console.table(
  summary.map((row) => ({
    Luồng: row.users,
    'Đạt/Tổng': `${row.passed}/${row.total}`,
    'TB (ms)': row.averageMeanMs.toFixed(1),
    'P95 (ms)': row.pooledP95Ms.toFixed(1),
    'Req/s': row.aggregateRequestsPerSecond.toFixed(1),
  })),
);

const breaches = summary.filter((row) => row.failed > 0 || row.pooledP95Ms > maxP95);
if (breaches.length) {
  console.error(`Vượt ngưỡng ở mức: ${breaches.map((row) => row.users).join(', ')} luồng.`);
  process.exitCode = 1;
}
