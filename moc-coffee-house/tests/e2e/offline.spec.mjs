import { expect, test } from '@playwright/test';
import { ShopPage } from './support/shop-page.mjs';

/** Các ca này chạy với service worker thật; những tệp khác chặn service worker để giả lập mạng. */
test.describe('Khi mất mạng', () => {
  let shop;
  test.beforeEach(async ({ page }) => {
    shop = new ShopPage(page);
    await shop.open('menu');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  });

  test('OF01 [RQ14] Mất mạng vẫn mở được trang, thực đơn, ảnh và giỏ hàng', async ({
    page,
    context,
  }) => {
    await shop.quickAdd('Matcha Latte');
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('#offline-banner')).toBeVisible();
    await expect(shop.menuCards).toHaveCount(6);
    await expect(page.locator('#cart-count')).toHaveText('1');
    const image = shop.menuCards.locator('img').first();
    await expect
      .poll(() => image.evaluate((node) => node.complete && node.naturalWidth > 0))
      .toBe(true);
  });

  test('OF02 [RQ14] Đặt đơn khi mất mạng được giữ lại, có mạng gửi lại là xong', async ({
    page,
    context,
  }) => {
    await shop.quickAdd('Matcha Latte');
    await page.goto('/#checkout');
    await shop.fillCustomer();
    await context.setOffline(true);
    await shop.submit.click();
    await expect(page.locator('#checkout-error')).toContainText('Chưa nhận được xác nhận');
    await expect(page.locator('#cart-count')).toHaveText('1');
    await context.setOffline(false);
    await expect(page.locator('#offline-banner')).toBeHidden();
    await shop.submit.click();
    await expect(page.locator('#success-view')).toBeVisible();
  });

  test('OF03 [RQ14] Đơn hàng không bao giờ nằm trong bộ nhớ đệm', async ({ page }) => {
    const order = await shop.placeOrder(['Matcha Latte']);
    await page.goto(`/#track/${order.id}`);
    await expect(page.locator('.track-card')).toBeVisible();
    const cached = await page.evaluate(async () => {
      const urls = [];
      for (const name of await caches.keys())
        for (const request of await (await caches.open(name)).keys())
          urls.push(new URL(request.url).pathname);
      return urls;
    });
    expect(cached).toContain('/api/products');
    expect(cached.filter((path) => path.startsWith('/api/orders'))).toEqual([]);
  });

  test('OF04 [RQ14] Trò chơi đã mở một lần thì chơi được khi mất mạng', async ({
    page,
    context,
  }) => {
    await page.goto('/san-loi');
    await expect(page.locator('#levels li:not(.daily)')).toHaveCount(10);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('#levels li:not(.daily)')).toHaveCount(10);
    await expect(page.getByRole('button', { name: 'Chạy ca này' })).toBeVisible();
  });
});
