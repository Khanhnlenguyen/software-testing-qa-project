import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SECURITY_HEADERS } from './respond.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** Trang có đường dẫn gọn. Mọi tệp khác phải khớp một trong các thư mục cho phép bên dưới. */
const PAGES = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/favicon.ico', 'assets/icon-192.png'],
  ['/lab', 'lab.html'],
  ['/san-loi', 'san-loi.html'],
  ['/chat-luong', 'chat-luong.html'],
  ['/dot-bien', 'dot-bien.html'],
  ['/mat-mang', 'mat-mang.html'],
]);
const FOLDERS = [
  { pattern: /^\/((?:assets|data)\/[a-z0-9-]+\.(?:webp|png|svg|json|woff2|txt))$/, base: 'public' },
  { pattern: /^\/((?:js|css)\/[a-z0-9-]+\.(?:js|css))$/, base: 'public' },
  { pattern: /^\/(sw\.js|manifest\.webmanifest)$/, base: 'public' },
  { pattern: /^\/(orders\/[a-z-]+\.mjs)$/, base: 'src' },
  { pattern: /^\/(domain\/(?:(?:bug-hunt|brew|network)\/)?[a-z-]+\.mjs)$/, base: 'src' },
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

/** Danh sách cho phép: đường dẫn ngoài bảng này không bao giờ chạm tới hệ thống tệp. */
export function resolveStaticFile(pathname) {
  const page = PAGES.get(pathname);
  if (page) return path.join(root, 'public', page);
  for (const { pattern, base } of FOLDERS) {
    const match = pattern.exec(pathname);
    if (!match) continue;
    const file = path.join(root, base, match[1]);
    return fs.existsSync(file) ? file : null;
  }
  return null;
}

export const NOT_FOUND_PAGE = path.join(root, 'public/404.html');

export function sendFile(req, res, file, status = 200) {
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': MIME[path.extname(file)],
    'Content-Length': fs.statSync(file).size,
    'Cache-Control': 'no-cache',
  });
  if (req.method === 'HEAD') return res.end();
  return fs.createReadStream(file).pipe(res);
}
