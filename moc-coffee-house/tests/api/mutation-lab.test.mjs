import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { openLabWorker } from '../support/lab-worker.mjs';
import { startTestServer } from '../support/test-server.mjs';

/** Tải đúng những tệp mà trình duyệt nhận từ máy chủ rồi chạy chúng, thay vì đọc từ ổ đĩa. */
describe('Phòng đột biến', () => {
  let app;
  let lab;
  let quality;
  let bundle;
  before(async () => {
    app = await startTestServer();
    const read = async (path) => (await app.get(path)).json();
    lab = await read('/data/mutation-lab.json');
    quality = await read('/data/quality.json');
    bundle = await (await app.get('/js/mutation-suite.js')).text();
  });
  after(() => app.close());

  test('ML06 [RQ19] Mã hiển thị trên trang trùng từng ký tự với mã máy chủ đang phát', async () => {
    for (const { name, source } of lab.files)
      assert.equal(await (await app.get(`/${name}`)).text(), source, name);
  });

  test('ML07 [RQ19] Mọi ca đều đạt trên mã gốc và mọi đột biến đều có ca đi qua', async () => {
    const worker = openLabWorker(bundle);
    const { tests } = await worker.next('ready');
    const { failed, covered, atLoad } = await worker.ask({ type: 'baseline' }, 'baseline');
    assert.ok(tests.length >= 150);
    assert.equal(failed, 0);
    const reached = new Set([...Object.keys(covered), ...atLoad]);
    for (const { mutants } of lab.files)
      for (const { id } of mutants) assert.ok(reached.has(id), `đột biến ${id}`);
  });

  test('ML08 [RQ19] Chạy đủ mọi đột biến cho kết quả khớp Stryker theo từng tệp', async () => {
    const worker = openLabWorker(bundle);
    const { tests } = await worker.next('ready');
    const { covered, atLoad } = await worker.ask({ type: 'baseline' }, 'baseline');
    const everyTest = tests.map((_, index) => index);
    const survivors = [];
    const killed = async (id) => {
      if (!atLoad.includes(id))
        return (await worker.ask({ type: 'mutant', id, ...covered[id] }, 'mutant')).failures.length;
      try {
        const fresh = openLabWorker(bundle, id);
        await fresh.next('ready');
        const reply = await fresh.ask(
          { type: 'mutant', id, tests: everyTest, hits: 1e6 },
          'mutant',
        );
        return reply.failures.length;
      } catch {
        return 1; // Mô-đun không nạp nổi cũng là một cách bị phát hiện.
      }
    };
    for (const { name, mutants } of lab.files) {
      let count = 0;
      for (const { id } of mutants)
        if (await killed(id)) count++;
        else survivors.push(id);
      const recorded = quality.mutation.files.find(({ file }) => file === name);
      assert.deepEqual([name, count], [name, recorded.killed]);
      assert.equal(mutants.length, recorded.killed + recorded.survived, name);
    }
    assert.deepEqual(survivors, Object.keys(lab.equivalents));
  });
});
