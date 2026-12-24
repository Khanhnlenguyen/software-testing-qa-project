import { expect, test } from '@playwright/test';
import { ShopPage } from './support/shop-page.mjs';

test.describe('Bố cục đáp ứng', () => {
  test('RS01 [RQ12] Không trang nào tràn ngang', async ({ page }) => {
    const shop = new ShopPage(page);
    await shop.fillCart(['Cà Phê Sữa Đá']);
    for (const view of [
      'home',
      'menu',
      'offers',
      'orders',
      'story',
      'contact',
      'checkout',
      'track',
    ]) {
      await page.goto(`/#${view}`);
      await expect(page.locator(`#${view}-view`)).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, view).toBeLessThanOrEqual(0);
    }
  });

  test('RS02 [RQ12] Điều hướng tới Ưu đãi được trên mọi khổ màn hình', async ({ page }) => {
    await new ShopPage(page).open();
    const toggle = page.locator('#mobile-menu');
    if (await toggle.isVisible()) {
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    }
    await page.locator('#main-nav').getByRole('link', { name: 'Ưu đãi' }).click();
    await expect(page.locator('#offers-view')).toBeVisible();
  });

  for (const [id, path, ready] of [
    ['RS03', '/lab', '#load-results'],
    ['RS04', '/san-loi', '#cabinet li'],
    ['RS05', '/chat-luong', '#explorer-rows tr'],
    ['RS06', '/duong-dan-la', 'h1'],
    ['RS07', '/dot-bien', '#code li'],
    ['RS08', '/mat-mang', '#keyed .bill'],
  ])
    test(`${id} [RQ12] Trang ${path} không tràn ngang`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator(ready).first()).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
});
