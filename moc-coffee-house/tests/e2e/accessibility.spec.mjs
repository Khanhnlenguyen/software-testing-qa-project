import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { GamePage } from './support/game-page.mjs';
import { ShopPage } from './support/shop-page.mjs';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function violations(page) {
  const { violations: found } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return found.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(' | ')}`);
}

test.describe('Khả năng tiếp cận WCAG 2.2 AA', () => {
  for (const [id, view] of [
    ['AX01', 'home'],
    ['AX02', 'menu'],
    ['AX03', 'offers'],
    ['AX04', 'orders'],
    ['AX05', 'story'],
    ['AX06', 'contact'],
    ['AX11', 'track'],
  ])
    test(`${id} [RQ11] Trang #${view} không có vi phạm`, async ({ page }) => {
      await new ShopPage(page).open(view);
      expect(await violations(page)).toEqual([]);
    });

  test('AX07 [RQ11] Giỏ hàng và trang đặt món không có vi phạm', async ({ page }) => {
    const shop = new ShopPage(page);
    await shop.fillCart(['Cà Phê Sữa Đá']);
    await shop.openCart();
    await expect(shop.toast).toBeHidden({ timeout: 6000 });
    expect(await violations(page)).toEqual([]);
    await page.locator('#go-checkout').click();
    await shop.submit.click();
    expect(await violations(page)).toEqual([]);
  });

  test('AX10 [RQ11] Hộp chi tiết, tìm kiếm, xác nhận và lịch sử không có vi phạm', async ({
    page,
  }) => {
    const shop = new ShopPage(page);
    await shop.open('menu');
    await page.locator('#open-search').click();
    expect(await violations(page)).toEqual([]);
    await page
      .locator('#search-results')
      .getByRole('button', { name: /Matcha Latte/ })
      .click();
    expect(await violations(page)).toEqual([]);
    await page.locator('#detail-form button[type="submit"]').click();
    await page.locator('#go-checkout').click();
    await shop.choosePickup();
    await shop.fillCustomer({ address: '' });
    await shop.submit.click();
    await expect(page.locator('#success-view')).toBeVisible();
    await expect(shop.toast).toBeHidden({ timeout: 6000 });
    expect(await violations(page)).toEqual([]);
    await page.goto('/#orders');
    await expect(page.locator('.history-card')).toBeVisible();
    expect(await violations(page)).toEqual([]);
  });

  test('AX08 [RQ11] Trang Lab không có vi phạm', async ({ page }) => {
    await page.goto('/lab');
    await page.locator('#catalog').click();
    await expect(page.locator('#products .product').first()).toBeVisible();
    expect(await violations(page)).toEqual([]);
  });

  test('AX09 [RQ11] Dùng được giỏ hàng chỉ bằng bàn phím', async ({ page }) => {
    const shop = new ShopPage(page);
    await shop.fillCart(['Cà Phê Sữa Đá']);
    await page.locator('#open-cart').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#close-cart')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#go-checkout')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#close-cart')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(shop.cart).toBeHidden();
    await expect(page.locator('#open-cart')).toBeFocused();
  });

  test('AX12 [RQ11] Trò chơi Săn lỗi không có vi phạm ở cả hai chế độ', async ({ page }) => {
    const game = new GamePage(page);
    await game.open('so-luong', { variant: 0 });
    await game.play({ 'Số ly': '0' }, 'Nhận');
    expect(await violations(page)).toEqual([]);
    await game.play({ 'Số ly': '11' }, 'Từ chối');
    await page.locator('.victory summary').click();
    await page.waitForTimeout(500);
    expect(await violations(page)).toEqual([]);
    await game.designMode();
    await game.addCase({ 'Số ly': '11' });
    await game.grade();
    expect(await violations(page)).toEqual([]);
  });

  test('AX13 [RQ11] Trang Chất lượng không có vi phạm', async ({ page }) => {
    await page.goto('/chat-luong');
    await expect(page.locator('#explorer-rows tr').first()).toBeVisible();
    for (const details of await page.locator('details').all())
      await details.evaluate((node) => (node.open = true));
    expect(await violations(page)).toEqual([]);
  });

  test('AX14 [RQ11] Trang theo dõi có đơn không có vi phạm', async ({ page }) => {
    const shop = new ShopPage(page);
    await shop.placeOrder(['Cà Phê Sữa Đá']);
    await page.getByRole('link', { name: 'Theo dõi đơn hàng' }).click();
    await expect(page.locator('.timeline')).toBeVisible();
    await expect(shop.toast).toBeHidden({ timeout: 6000 });
    expect(await violations(page)).toEqual([]);
  });

  test('AX15 [RQ11] Quầy pha không có vi phạm với món phông sáng lẫn phông tối', async ({
    page,
  }) => {
    await new ShopPage(page).open();
    for (const drink of ['coffee', 'coldbrew', 'espresso', 'matcha', 'peach', 'tea']) {
      await page
        .locator(`#brew-form label:has(input[name="drink"][value="${drink}"])`)
        .dispatchEvent('click');
      expect(await violations(page), drink).toEqual([]);
    }
  });

  test('AX16 [RQ11] Phòng đột biến không có vi phạm trước và sau khi cấy lỗi', async ({ page }) => {
    await page.goto('/dot-bien');
    await expect(page.locator('#status')).toContainText('ca đạt trên mã gốc');
    expect(await violations(page)).toEqual([]);
    await page.getByRole('button', { name: 'Phút cuối của giờ vàng' }).click();
    await expect(page.locator('#outcome').getByRole('heading')).toBeVisible();
    expect(await violations(page)).toEqual([]);
  });

  test('AX17 [RQ11] Phòng mất mạng không có vi phạm', async ({ page }) => {
    await page.goto('/mat-mang');
    await page.getByRole('button', { name: 'Cho 1.000 khách đặt đơn' }).click();
    await expect(page.locator('#crowd-result')).toBeVisible({ timeout: 30_000 });
    expect(await violations(page)).toEqual([]);
  });

  test('AX18 [RQ21] Giao diện tối không có vi phạm trên mọi trang của cửa hàng', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    const shop = new ShopPage(page);
    for (const view of ['home', 'menu', 'offers', 'orders', 'story', 'contact', 'track']) {
      await shop.open(view);
      expect(await violations(page), view).toEqual([]);
    }
    await shop.fillCart(['Cà Phê Sữa Đá']);
    await shop.openCart();
    await expect(shop.toast).toBeHidden({ timeout: 6000 });
    expect(await violations(page), 'giỏ hàng').toEqual([]);
    await page.locator('#go-checkout').click();
    await shop.submit.click();
    expect(await violations(page), 'đặt món').toEqual([]);
  });

  test('AX19 [RQ21] Giao diện tối không có vi phạm trong các phòng kiểm thử', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    for (const [path, ready] of [
      ['/dot-bien', '#code li'],
      ['/mat-mang', '#keyed .bill'],
      ['/san-loi', '#levels li'],
      ['/chat-luong', '#explorer-rows tr'],
    ]) {
      await page.goto(path);
      await expect(page.locator(ready).first()).toBeVisible();
      expect(await violations(page), path).toEqual([]);
    }
  });
});
