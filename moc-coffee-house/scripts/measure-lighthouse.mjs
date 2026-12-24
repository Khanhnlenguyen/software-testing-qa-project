/**
 * Đo Lighthouse nhiều lần rồi lấy trung vị, ghi results/lighthouse/summary.json.
 *   node scripts/measure-lighthouse.mjs https://moc-coffee-house-qa.netlify.app [số lần]
 * Cần Chrome trên máy (đặt CHROME_PATH nếu không ở vị trí mặc định).
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { quantile } from '../src/domain/stats.mjs';

const [base = 'http://127.0.0.1:4181', runs = '3'] = process.argv.slice(2);
const PAGES = [
  ['/', 'Cửa hàng'],
  ['/dot-bien', 'Phòng đột biến'],
  ['/mat-mang', 'Phòng mất mạng'],
  ['/san-loi', 'Săn lỗi'],
  ['/chat-luong', 'Chất lượng'],
];
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'lighthouse-'));
let version = '';

function once(url, device, index) {
  const output = path.join(folder, `${index}.json`);
  const { status, stderr } = spawnSync(
    'npx',
    [
      '--yes',
      'lighthouse@12',
      url,
      '--output=json',
      `--output-path=${output}`,
      '--quiet',
      '--only-categories=performance,accessibility,best-practices,seo',
      '--chrome-flags=--headless=new --no-sandbox',
      ...(device === 'desktop' ? ['--preset=desktop'] : []),
    ],
    { encoding: 'utf8', shell: process.platform === 'win32' },
  );
  if (status !== 0) throw new Error(stderr.slice(-2000));
  const report = JSON.parse(fs.readFileSync(output, 'utf8'));
  version = report.lighthouseVersion;
  const score = (name) => Math.round(report.categories[name].score * 100);
  const value = (name) => report.audits[name].numericValue;
  return {
    performance: score('performance'),
    accessibility: score('accessibility'),
    bestPractices: score('best-practices'),
    seo: score('seo'),
    lcpMs: Math.round(value('largest-contentful-paint')),
    tbtMs: Math.round(value('total-blocking-time')),
    cls: Number(value('cumulative-layout-shift').toFixed(3)),
  };
}

const pages = [];
for (const [page, title] of PAGES)
  for (const device of ['mobile', 'desktop']) {
    const samples = Array.from({ length: Number(runs) }, (_, index) =>
      once(new URL(page, base).href, device, index),
    );
    const median = Object.fromEntries(
      Object.keys(samples[0]).map((name) => [
        name,
        quantile(
          samples.map((sample) => sample[name]),
          0.5,
        ),
      ]),
    );
    pages.push({ page, title, device, ...median });
    console.log(page, device, JSON.stringify(median));
  }

const local = ['127.0.0.1', 'localhost'].includes(new URL(base).hostname);
const summary = {
  measuredAt: new Date().toISOString(),
  version,
  runs: Number(runs),
  target: local ? 'máy chủ cục bộ' : new URL(base).hostname,
  cpu: os.cpus()[0]?.model ?? '',
  pages,
};
const target = new URL('../results/lighthouse/', import.meta.url);
fs.mkdirSync(target, { recursive: true });
fs.writeFileSync(new URL('summary.json', target), `${JSON.stringify(summary, null, 2)}\n`);
