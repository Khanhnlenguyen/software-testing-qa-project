import { expect, test } from '@playwright/test';

const KB = 1024;

test.describe('Ngân sách hiệu năng', () => {
  test('PF01 [RQ12] Trang chủ tải dưới 850 KB và không xô lệch bố cục', async ({ page }) => {
    await page.addInitScript(() => {
      window.layoutShift = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries())
          if (!entry.hadRecentInput) window.layoutShift += entry.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('/', { waitUntil: 'networkidle' });
    const { bytes, requests, shift } = await page.evaluate(() => {
      const entries = [
        ...performance.getEntriesByType('navigation'),
        ...performance.getEntriesByType('resource'),
      ];
      return {
        bytes: entries.reduce((sum, entry) => sum + entry.encodedBodySize, 0),
        requests: entries.length,
        shift: window.layoutShift,
      };
    });
    expect(bytes / KB).toBeLessThan(850);
    expect(requests).toBeLessThan(50);
    expect(shift).toBeLessThan(0.1);
  });

  test('PF02 [RQ12] Không trang nào tải tài nguyên từ máy chủ bên ngoài', async ({ page }) => {
    const foreign = [];
    page.on('request', (request) => {
      const { protocol, hostname } = new URL(request.url());
      if (protocol.startsWith('http') && hostname !== '127.0.0.1') foreign.push(request.url());
    });
    for (const path of ['/', '/lab', '/san-loi', '/chat-luong', '/dot-bien', '/mat-mang'])
      await page.goto(path, { waitUntil: 'networkidle' });
    expect(foreign).toEqual([]);
  });

  test('PF03 [RQ12] Các phòng kiểm thử không xô lệch bố cục khi dữ liệu về', async ({ page }) => {
    await page.addInitScript(() => {
      window.layoutShift = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries())
          if (!entry.hadRecentInput) window.layoutShift += entry.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    for (const path of ['/dot-bien', '/mat-mang', '/san-loi', '/chat-luong']) {
      await page.goto(path, { waitUntil: 'networkidle' });
      await expect(page.locator('main[data-ready]')).toBeVisible();
      expect(await page.evaluate(() => window.layoutShift), path).toBeLessThan(0.1);
    }
  });
});
