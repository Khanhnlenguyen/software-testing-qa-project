import { pbkdf2 } from 'node:crypto';
import { promisify } from 'node:util';

const ITERATIONS = 50_000;
const derive = promisify(pbkdf2);

/** Tác vụ CPU có khối lượng cố định, dùng làm đối tượng đo tải. */
export async function runWork() {
  const started = performance.now();
  const key = await derive('devtools-lab', 'synthetic-lab-salt', ITERATIONS, 32, 'sha256');
  return {
    ok: true,
    task: 'pbkdf2-sha256',
    iterations: ITERATIONS,
    digest: key.toString('hex'),
    serverMs: Number((performance.now() - started).toFixed(3)),
  };
}
