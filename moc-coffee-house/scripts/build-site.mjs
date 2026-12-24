/**
 * Dựng thư mục dist/ cho Netlify: trang tĩnh, mô-đun nghiệp vụ dùng chung và tệp _headers.
 * Tiêu đề bảo mật lấy từ mã máy chủ nên hai môi trường không thể lệch nhau.
 */
import fs from 'node:fs';
import { SECURITY_HEADERS } from '../src/http/respond.mjs';

const here = (path) => new URL(`../${path}`, import.meta.url);

fs.rmSync(here('dist/'), { recursive: true, force: true });
fs.cpSync(here('public/'), here('dist/'), { recursive: true });
fs.cpSync(here('src/domain/'), here('dist/domain/'), { recursive: true });
fs.cpSync(here('src/orders/'), here('dist/orders/'), { recursive: true });
fs.copyFileSync(here('public/assets/icon-192.png'), here('dist/favicon.ico'));

const rules = {
  '/*': SECURITY_HEADERS,
  '/assets/*': { 'Cache-Control': 'public, max-age=86400' },
  '/domain/*': { 'Content-Type': 'text/javascript; charset=utf-8' },
  '/orders/*': { 'Content-Type': 'text/javascript; charset=utf-8' },
  '/manifest.webmanifest': { 'Content-Type': 'application/manifest+json; charset=utf-8' },
  '/sw.js': { 'Cache-Control': 'no-cache' },
};
const headers = Object.entries(rules)
  .map(([path, entries]) =>
    [path, ...Object.entries(entries).map(([name, value]) => `  ${name}: ${value}`)].join('\n'),
  )
  .join('\n');
fs.writeFileSync(here('dist/_headers'), `${headers}\n`);

const files = fs.readdirSync(here('dist/'), { recursive: true, withFileTypes: true });
console.log(`Đã dựng dist/ với ${files.filter((entry) => entry.isFile()).length} tệp.`);
