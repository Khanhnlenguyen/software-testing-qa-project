import { pbkdf2 } from 'node:crypto';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { products as catalog } from './domain/catalog.mjs';
import { BusinessRuleError } from './domain/shop-logic.mjs';
import { readJsonObject } from './http/body.mjs';
import { HttpError } from './http/errors.mjs';
import { sendJson } from './http/respond.mjs';
import { resolveStaticFile, sendFile } from './http/static-files.mjs';
import { createLoadRunner, LOAD_LEVELS } from './load/load-runner.mjs';
import { createOrderService, IdempotencyConflictError } from './orders/order-service.mjs';

const defaultResults = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../results/load',
);
const PBKDF2_ITERATIONS = 50_000;

function parsePath(rawUrl) {
  try {
    return new URL(rawUrl, 'http://127.0.0.1').pathname;
  } catch {
    throw new HttpError(400, 'Đường dẫn yêu cầu không hợp lệ.');
  }
}

/** Tạo máy chủ chưa lắng nghe cổng, để mỗi bộ kiểm thử có một phiên bản độc lập. */
export function createApp({
  products = catalog,
  resultsDir = defaultResults,
  loadRequests = 300,
  logger = console,
} = {}) {
  const orders = createOrderService({ products });
  const load = createLoadRunner({ resultsDir, requests: loadRequests });
  let workCount = 0;

  const api = {
    '/api/products': {
      GET: (req, res) => sendJson(res, 200, { products, source: 'DevTools Lab' }),
    },
    '/api/orders': {
      POST: async (req, res) => {
        const body = await readJsonObject(req);
        const key = req.headers['idempotency-key'];
        if (typeof key !== 'string' || key.length < 8 || key.length > 100)
          throw new HttpError(400, 'Thiếu khóa giao dịch hợp lệ.');
        const { created, order } = orders.place(key, body);
        if (created) logger.info('[Mộc API] Đơn mô phỏng', order.id, order.total);
        sendJson(res, created ? 201 : 200, order);
      },
    },
    '/api/health': {
      GET: (req, res) =>
        sendJson(res, 200, {
          ok: true,
          workCount,
          node: process.version,
          platform: os.platform(),
          release: os.release(),
          cpu: os.cpus()[0]?.model ?? 'unknown',
          logicalCpus: os.cpus().length,
        }),
    },
    '/api/work': {
      GET: (req, res) => {
        const started = performance.now();
        workCount++;
        pbkdf2('devtools-lab', 'synthetic-lab-salt', PBKDF2_ITERATIONS, 32, 'sha256', (err, key) =>
          err
            ? sendJson(res, 500, { message: 'Tác vụ mô phỏng không hoàn tất.' })
            : sendJson(res, 200, {
                ok: true,
                task: 'pbkdf2-sha256',
                iterations: PBKDF2_ITERATIONS,
                digest: key.toString('hex'),
                serverMs: Number((performance.now() - started).toFixed(3)),
              }),
        );
      },
    },
    '/api/load': {
      GET: (req, res) => sendJson(res, 200, load.current()),
      POST: async (req, res) => {
        const { users } = await readJsonObject(req, { limit: 1_000 });
        if (!LOAD_LEVELS.includes(users)) throw new HttpError(422, 'Chọn 1, 10 hoặc 30 luồng.');
        if (load.running) throw new HttpError(409, 'Một kịch bản đang chạy.');
        sendJson(res, 202, load.start(req.socket.localPort, users));
      },
    },
    '/api/results': {
      GET: (req, res) => sendJson(res, 200, load.results()),
    },
  };

  async function handle(req, res) {
    const pathname = parsePath(req.url);
    if (Object.hasOwn(api, pathname)) {
      const handler = Object.hasOwn(api[pathname], req.method) && api[pathname][req.method];
      if (!handler)
        throw new HttpError(405, 'Phương thức không được hỗ trợ.', {
          Allow: Object.keys(api[pathname]).join(', '),
        });
      return handler(req, res);
    }
    const file = resolveStaticFile(pathname);
    if (!file && pathname !== '/favicon.ico') throw new HttpError(404, 'Không tìm thấy.');
    if (!['GET', 'HEAD'].includes(req.method))
      throw new HttpError(405, 'Phương thức không được hỗ trợ.', { Allow: 'GET, HEAD' });
    if (file) return sendFile(req, res, file);
    res.writeHead(204);
    return res.end();
  }

  const server = http.createServer(async (req, res) => {
    try {
      await handle(req, res);
    } catch (error) {
      if (error instanceof HttpError)
        return sendJson(res, error.status, { message: error.message }, error.headers);
      if (error instanceof IdempotencyConflictError)
        return sendJson(res, 409, { message: error.message });
      if (error instanceof BusinessRuleError)
        return sendJson(res, 422, {
          message: error.message,
          ...(error.errors && { errors: error.errors }),
        });
      logger.error('[Mộc API] Lỗi không mong đợi', error);
      if (!res.headersSent) sendJson(res, 500, { message: 'Máy chủ gặp lỗi không mong đợi.' });
      else res.destroy();
    }
  });
  server.on('close', () => load.stop());
  return server;
}
