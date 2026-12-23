import http from 'node:http';
import { performance } from 'node:perf_hooks';

/** Tiến trình con phát tải theo mô hình vòng kín: mỗi luồng chỉ gửi tiếp khi đã nhận phản hồi. */
const [port, users, total] = process.argv.slice(2).map(Number);
const agent = new http.Agent({ keepAlive: true, maxSockets: users });

function isValid(status, body) {
  try {
    const data = JSON.parse(body);
    return status === 200 && data.ok === true && /^[0-9a-f]{64}$/.test(data.digest);
  } catch {
    return false;
  }
}

function sendOnce() {
  return new Promise((resolve) => {
    const start = performance.now();
    const elapsed = () => performance.now() - start;
    const req = http.get({ hostname: '127.0.0.1', port, path: '/api/work', agent }, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () =>
        resolve({
          ms: elapsed(),
          status: res.statusCode,
          valid: isValid(res.statusCode, body),
        }),
      );
    });
    req.setTimeout(30_000, () => req.destroy(new Error('timeout')));
    req.on('error', (error) =>
      resolve({ ms: elapsed(), status: 0, valid: false, error: error.message }),
    );
  });
}

const samples = [];
let next = 0;
const start = performance.now();
await Promise.all(
  Array.from({ length: users }, async () => {
    while (next < total) {
      const index = next++;
      samples[index] = await sendOnce();
    }
  }),
);
const durationMs = performance.now() - start;
const times = samples.map((sample) => sample.ms).sort((a, b) => a - b);
const percentile = (p) => times[Math.ceil(times.length * p) - 1];
const passed = samples.filter((sample) => sample.valid).length;

process.send(
  {
    endedAt: new Date().toISOString(),
    total,
    users,
    model: 'closed loop, no think time, fixed total requests',
    durationMs,
    requestsPerSecond: total / (durationMs / 1000),
    meanMs: times.reduce((sum, ms) => sum + ms, 0) / total,
    p50Ms: percentile(0.5),
    p95Ms: percentile(0.95),
    minMs: times[0],
    maxMs: times.at(-1),
    passed,
    failed: total - passed,
    samples,
  },
  () => {
    agent.destroy();
    process.disconnect();
  },
);
