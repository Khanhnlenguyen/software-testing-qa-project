import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SECURITY_HEADERS } from './respond.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const inPublic = (name) => path.join(root, 'public', name);
const inDomain = (name) => path.join(root, 'src/domain', name);

/** Danh sách cho phép: đường dẫn ngoài bảng này không bao giờ chạm tới hệ thống tệp. */
const routes = new Map([
  ['/', inPublic('store.html')],
  ['/index.html', inPublic('store.html')],
  ['/store.js', inPublic('store.js')],
  ['/store.css', inPublic('store.css')],
  ['/lab', inPublic('lab.html')],
  ['/lab.js', inPublic('lab.js')],
  ['/lab.css', inPublic('lab.css')],
  ['/lab-polish.css', inPublic('lab-polish.css')],
  ['/domain/rules.mjs', inDomain('rules.mjs')],
  ['/domain/shop-logic.mjs', inDomain('shop-logic.mjs')],
  ['/domain/product-search.mjs', inDomain('product-search.mjs')],
]);
const ASSET = /^\/assets\/([a-z0-9-]+\.(?:webp|json|ttf|txt))$/;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
};

export function resolveStaticFile(pathname) {
  const asset = ASSET.exec(pathname);
  const file = asset ? inPublic(path.join('assets', asset[1])) : routes.get(pathname);
  return file && fs.existsSync(file) ? file : null;
}

export function sendFile(req, res, file) {
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    'Content-Type': MIME[path.extname(file)],
    'Content-Length': fs.statSync(file).size,
    'Cache-Control': 'no-cache',
  });
  if (req.method === 'HEAD') return res.end();
  return fs.createReadStream(file).pipe(res);
}
