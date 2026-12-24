import { expect, test } from '@playwright/test';
import { ShopPage } from './support/shop-page.mjs';

const theme = (page) => page.locator('html').getAttribute('data-theme');
const luminance = (page) =>
  page.evaluate(() => {
    const [r, g, b] = getComputedStyle(document.body)
      .backgroundColor.match(/[\d.]+/g)
      .map(Number);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  });

test.describe('Giao diện sáng và tối', () => {
  test('TH01 [RQ21] Lần đầu mở theo đúng thiết lập của hệ thống', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    expect(await theme(page)).toBe('dark');
    expect(await luminance(page)).toBeLessThan(40);
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(await luminance(page)).toBeGreaterThan(200);
  });

  test('TH02 [RQ21] Lựa chọn tay được nhớ qua lần tải lại và giữa các trang', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await new ShopPage(page).open();
    await page.getByRole('button', { name: 'Chuyển sang giao diện tối' }).click();
    await page.reload();
    expect(await theme(page)).toBe('dark');
    for (const path of ['/dot-bien', '/mat-mang', '/san-loi', '/chat-luong']) {
      await page.goto(path);
      expect(await theme(page), path).toBe('dark');
      expect(await luminance(page), path).toBeLessThan(40);
    }
    await page.getByRole('button', { name: 'Chuyển sang giao diện sáng' }).click();
    await page.goto('/');
    expect(await theme(page)).toBe('light');
  });

  test('TH03 [RQ21] Giao diện được chọn trước khi trang vẽ khung hình đầu', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.addInitScript(() => {
      window.firstTheme = null;
      new MutationObserver((_, observer) => {
        if (!document.body) return;
        window.firstTheme = document.documentElement.dataset.theme ?? 'chưa có';
        observer.disconnect();
      }).observe(document, { childList: true, subtree: true });
    });
    await page.goto('/');
    expect(await page.evaluate(() => window.firstTheme)).toBe('dark');
  });

  test('TH04 [RQ21] Trình duyệt chặn bộ nhớ thì nút đổi giao diện vẫn chạy', async ({ page }) => {
    await page.addInitScript(() => {
      for (const name of ['getItem', 'setItem'])
        Storage.prototype[name] = () => {
          throw new DOMException('Bị chặn', 'SecurityError');
        };
    });
    await page.emulateMedia({ colorScheme: 'light' });
    await new ShopPage(page).open();
    await page.locator('#theme-toggle').click();
    expect(await theme(page)).toBe('dark');
  });
});
