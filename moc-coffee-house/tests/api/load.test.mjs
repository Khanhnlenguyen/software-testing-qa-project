import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { createLoadRunner } from '../../src/lab/load-runner.mjs';
import { startTestServer } from '../support/test-server.mjs';

const post = (app, body) =>
  app.get('/api/load', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

describe('Điều phối thực nghiệm tải', () => {
  let app;
  before(async () => (app = await startTestServer({ loadRequests: 20 })));
  after(() => app.close());

  test('AP19 [RQ07] Chưa chạy kịch bản nào thì trạng thái là idle', async () => {
    assert.deepEqual(await (await app.get('/api/load')).json(), { status: 'idle' });
    assert.deepEqual(await (await app.get('/api/results')).json(), []);
  });
  test('AP20 [RQ07] Từ chối mức đồng thời ngoài 1, 10, 30', async () => {
    for (const users of [0, 2, 31, '10', null])
      assert.equal((await post(app, { users })).status, 422, String(users));
  });
  test('AP22 [RQ08] Nội dung yêu cầu đo tải vượt 1.000 byte trả về 413', async () => {
    assert.equal((await post(app, { users: 1, filler: 'x'.repeat(1000) })).status, 413);
    assert.deepEqual(await (await app.get('/api/load')).json(), { status: 'idle' });
  });
  test('AP21 [RQ07] Chạy 10 luồng, chặn kịch bản thứ hai và lưu kết quả', async () => {
    assert.equal((await post(app, { users: 10 })).status, 202);
    assert.equal((await post(app, { users: 1 })).status, 409);

    let job;
    for (let i = 0; i < 200; i++) {
      job = await (await app.get('/api/load')).json();
      if (job.status !== 'running') break;
      await sleep(50);
    }
    assert.deepEqual([job.status, job.users, job.passed, job.failed], ['complete', 10, 20, 0]);
    assert.ok(job.p50Ms <= job.p95Ms && job.p95Ms <= job.maxMs);
  });
  test('BN29 [RQ07] Danh sách kết quả bỏ qua tệp tổng hợp', async () => {
    fs.writeFileSync(path.join(app.resultsDir, 'load-series.json'), '{"summary":[]}');
    const rows = await (await app.get('/api/results')).json();
    assert.equal(rows.length, 1);
    assert.ok(rows.every((row) => row.users === 10 && Number.isFinite(row.total)));
  });
  test('AP42 [RQ07] Lệnh npm run load chạy trọn 9 lượt và ghi tệp tổng hợp', () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'moc-load-'));
    try {
      const script = fileURLToPath(new URL('../load/run-load-series.mjs', import.meta.url));
      const { status, stderr } = spawnSync(
        process.execPath,
        [script, '--requests', '5', '--out', out],
        { encoding: 'utf8', timeout: 60_000, env: { ...process.env, MAX_P95_MS: '60000' } },
      );
      assert.equal(status, 0, stderr);
      const { summary, runs } = JSON.parse(fs.readFileSync(path.join(out, 'load-series.json')));
      assert.equal(runs.length, 9);
      assert.deepEqual(
        summary.map(({ users, total, failed }) => [users, total, failed]),
        [
          [1, 15, 0],
          [10, 15, 0],
          [30, 15, 0],
        ],
      );
    } finally {
      fs.rmSync(out, { recursive: true, force: true });
    }
  });
  test('AP43 [RQ07] Lượt mới bắt đầu ngay khi lượt trước vừa xong vẫn hoàn tất', async () => {
    const resultsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moc-load-'));
    const app = await startTestServer();
    const runner = createLoadRunner({ resultsDir, requests: 5 });
    // Không chờ thêm nhịp nào: tiến trình con của lượt trước lúc này còn chưa kịp thoát.
    const finished = async () => {
      while (runner.running) await new Promise((resolve) => setImmediate(resolve));
      return runner.current().status;
    };
    try {
      for (let round = 0; round < 3; round++) {
        runner.start(new URL(app.base).port, 1);
        assert.equal(await finished(), 'complete', `lượt ${round + 1}`);
      }
      assert.equal(runner.results().length, 3);
    } finally {
      runner.stop();
      await app.close();
      fs.rmSync(resultsDir, { recursive: true, force: true });
    }
  });
});
