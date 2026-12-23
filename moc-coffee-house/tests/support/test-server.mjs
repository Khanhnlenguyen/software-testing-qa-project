import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../../src/app.mjs';

const silent = { info() {}, error() {} };

/** Khởi động một máy chủ riêng trên cổng trống, có thư mục kết quả tạm. */
export async function startTestServer(options = {}) {
  const resultsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moc-results-'));
  const server = createApp({ logger: silent, resultsDir, ...options });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  return {
    base,
    port,
    resultsDir,
    get: (pathname, init) => fetch(base + pathname, init),
    async postOrder(body, { key = randomUUID(), headers = {} } = {}) {
      const response = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key, ...headers },
        body: typeof body === 'string' ? body : JSON.stringify(body),
      });
      return { status: response.status, headers: response.headers, body: await response.json() };
    },
    /** Gửi nguyên văn một yêu cầu HTTP, kể cả đường dẫn mà fetch không cho phép. */
    raw(text) {
      return new Promise((resolve, reject) => {
        const socket = net.connect(port, '127.0.0.1', () => socket.write(text));
        let data = '';
        socket.setTimeout(3000, () => socket.destroy(new Error('Máy chủ không phản hồi')));
        socket.on('data', (chunk) => (data += chunk));
        socket.on('end', () => resolve(data));
        socket.on('error', reject);
      });
    },
    async close() {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      fs.rmSync(resultsDir, { recursive: true, force: true });
    },
  };
}
