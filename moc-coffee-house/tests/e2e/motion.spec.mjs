import { expect, test } from '@playwright/test';
import { ShopPage } from './support/shop-page.mjs';

test.use({ contextOptions: { reducedMotion: 'no-preference' } });

test.describe('Chuyển động', () => {
  test('MV01 [RQ21] Thêm món thì ảnh bay vào giỏ rồi tự dọn khỏi trang', async ({ page }) => {
    const shop = new ShopPage(page);
    await shop.open('menu');
    await page.evaluate(() => {
      window.flights = 0;
      new MutationObserver((records) => {
        for (const { addedNodes } of records)
          for (const node of addedNodes) if (node.className === 'flying-drink') window.flights++;
      }).observe(document.body, { childList: true });
    });
    await shop.quickAdd('Matcha Latte');
    await expect.poll(() => page.evaluate(() => window.flights)).toBe(1);
    await expect(page.locator('.flying-drink')).toHaveCount(0);
    await expect(page.locator('#cart-count')).toHaveText('1');
  });

  test('MV02 [RQ21] Số tiền chạy tới đúng giá cuối cùng', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-24T08:00:00+07:00'));
    await new ShopPage(page).open();
    await page.clock.resume();
    await page.locator('#brew-form label:has(input[name="size"][value="L"])').click();
    await expect(page.locator('#brew-price')).toHaveText('55.000 đ');
  });

  test('MV03 [RQ21] Mở chi tiết bằng chuyển cảnh vẫn ra đúng món và đóng được', async ({
    page,
  }) => {
    const shop = new ShopPage(page);
    await shop.open('menu');
    await shop.menuCards
      .first()
      .getByRole('button', { name: /Xem chi tiết/ })
      .click();
    const dialog = page.locator('#product-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { level: 2 })).toHaveText('Cà Phê Sữa Đá');
    await page.locator('#close-detail').click();
    await expect(dialog).toBeHidden();
  });

  test('MV04 [RQ21] Sơ đồ gói tin phát hết thì hiện kết luận', async ({ page }) => {
    await page.goto('/mat-mang');
    await expect(page.locator('#unkeyed .bill')).toHaveCSS('visibility', 'hidden');
    await expect(page.locator('#unkeyed .bill')).toHaveCSS('visibility', 'visible', {
      timeout: 10_000,
    });
  });
});
