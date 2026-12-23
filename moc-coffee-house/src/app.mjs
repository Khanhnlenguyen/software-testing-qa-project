import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApi } from './api/create-api.mjs';
import { products as catalog } from './domain/catalog.mjs';
import { readJsonObject } from './http/body.mjs';
import { HttpError } from './http/errors.mjs';
import { sendWebResponse, toWebRequest } from './http/node-adapter.mjs';
import { json } from './http/respond.mjs';
import { NOT_FOUND_PAGE, resolveStaticFile, sendFile } from './http/static-files.mjs';
import { createLoadRunner, LOAD_LEVELS } from './lab/load-runner.mjs';
import { runWork } from './lab/work.mjs';
import { createMemoryStore } from './orders/memory-store.mjs';
import { createOrderService } from './orders/order-service.mjs';

const defaultResults = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../results/load',
);
/** Request chuẩn web từ chối các phương thức này, nên phải chặn trước khi chuyển đổi. */
const FORBIDDEN_METHODS = new Set(['CONNECT', 'TRACE', 'TRACK']);

function parseUrl(rawUrl) {
  try {
    return new URL(rawUrl, 'http://127.0.0.1');
  } catch {
    return null;
  }
}

/** Tạo máy chủ chưa lắng nghe cổng, để mỗi bộ kiểm thử có một phiên bản độc lập. */
export function createApp({
  products = catalog,
  store = createMemoryStore(),
  now,
  resultsDir = defaultResults,
  loadRequests = 300,
  logger = console,
} = {}) {
  const load = createLoadRunner({ resultsDir, requests: loadRequests });
  let workCount = 0;
  let port = 0;

  const api = createApi({
    products,
    orders: createOrderService({ products, store, now }),
    logger,
    health: () => ({
      runtime: 'node',
      workCount,
      node: process.version,
      platform: os.platform(),
      release: os.release(),
      cpu: os.cpus()[0]?.model ?? 'unknown',
      logicalCpus: os.cpus().length,
    }),
    extraRoutes: {
      '/api/work': {
        GET: async () => {
          workCount++;
          return json(200, await runWork());
        },
      },
      '/api/load': {
        GET: () => json(200, load.current()),
        POST: async ({ request }) => {
          const { users } = await readJsonObject(request, { limit: 1_000 });
          if (!LOAD_LEVELS.includes(users)) throw new HttpError(422, 'Chọn 1, 10 hoặc 30 luồng.');
          if (load.running) throw new HttpError(409, 'Một kịch bản đang chạy.');
          return json(202, load.start(port, users));
        },
      },
      '/api/results': { GET: () => json(200, load.results()) },
    },
  });

  async function handle(req, res) {
    const url = parseUrl(req.url);
    if (!url) return sendWebResponse(res, json(400, { message: 'Đường dẫn không hợp lệ.' }));
    const reject = (allow) =>
      sendWebResponse(
        res,
        json(405, { message: 'Phương thức không được hỗ trợ.' }, { Allow: allow }),
      );
    if (FORBIDDEN_METHODS.has(req.method)) return reject('GET, HEAD, POST');

    const response = await api(toWebRequest(req, url));
    if (response) return sendWebResponse(res, response);

    const file = resolveStaticFile(url.pathname);
    if (!['GET', 'HEAD'].includes(req.method)) return reject('GET, HEAD');
    return file ? sendFile(req, res, file) : sendFile(req, res, NOT_FOUND_PAGE, 404);
  }

  const server = http.createServer((req, res) => {
    handle(req, res).catch((error) => {
      logger.error('[Mộc] Lỗi khi phản hồi', error);
      if (res.headersSent) return res.destroy();
      return sendWebResponse(res, json(500, { message: 'Máy chủ gặp lỗi không mong đợi.' }));
    });
  });
  server.on('listening', () => (port = server.address().port));
  server.on('close', () => load.stop());
  return server;
}
