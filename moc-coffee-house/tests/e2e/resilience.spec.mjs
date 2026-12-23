import { expect, test } from '@playwright/test';
import { ShopPage } from './support/shop-page.mjs';

test.describe('Lỗi mạng và dữ liệu hỏng', () => {
  let shop;
  test.beforeEach(({ page }) => {
    shop = new ShopPage(page);
  });

  const goToCheckout = async (page) => {
    await shop.fillCart(['Cà Phê Sữa Đá']);
    await page.goto('/#checkout');
    await shop.fillCustomer();
  };

  test('E207 [RQ05] Mất phản hồi sau khi máy chủ đã tạo đơn, gửi lại không tạo đơn thứ hai', async ({
    page,
  }) => {
    const seen = [];
    await page.route('**/api/orders', async (route) => {
      const response = await route.fetch();
      seen.push({
        status: response.status(),
        id: (await response.json()).id,
        key: route.request().headers()['idempotency-key'],
      });
      return seen.length === 1 ? route.abort('connectionreset') : route.fulfill({ response });
    });
    await goToCheckout(page);
    await shop.submit.click();
    await expect(page.locator('#checkout-error')).toContainText('Chưa nhận được xác nhận');
    await expect(page.locator('#cart-count')).toHaveText('1');

    await shop.submit.click();
    await expect(page.locator('#success-order')).toContainText(seen[0].id);
    expect(seen.map((reply) => reply.status)).toEqual([201, 200]);
    expect(seen[1].id).toBe(seen[0].id);
    expect(seen[1].key).toBe(seen[0].key);
  });

  test('E208 [RQ08] Máy chủ trả 503 thì giữ nguyên giỏ và biểu mẫu', async ({ page }) => {
    await page.route('**/api/orders', (route) =>
      route.fulfill({ status: 503, json: { message: 'Máy chủ đang bận.' } }),
    );
    await goToCheckout(page);
    await shop.submit.click();
    await expect(page.locator('#checkout-error')).toHaveText('Máy chủ đang bận.');
    await expect(shop.submit).toBeEnabled();
    await expect(page.locator('#checkout-form [name="name"]')).toHaveValue('Khách Kiểm Thử');
    await expect(page.locator('#cart-count')).toHaveText('1');
  });

  test('E209 [RQ05] Nhấn đúp nút đặt hàng chỉ gửi một yêu cầu', async ({ page }) => {
    let calls = 0;
    await page.route('**/api/orders', async (route) => {
      calls++;
      await new Promise((resolve) => setTimeout(resolve, 300));
      return route.continue();
    });
    await goToCheckout(page);
    await shop.submit.dblclick();
    await expect(page.locator('#success-view')).toBeVisible();
    expect(calls).toBe(1);
  });

  test('E210 [RQ08] Không tải được danh mục thì báo rõ thay vì để trang trắng', async ({
    page,
  }) => {
    await page.route('**/api/products', (route) => route.fulfill({ status: 500, body: '' }));
    await page.goto('/#menu');
    await expect(page.locator('#menu-products')).toContainText('Chưa tải được thực đơn');
  });

  test('E211 [RQ06] localStorage hỏng không làm sập trang', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('moc-cart-v1', '[{"id":"tea","qty":999},null,{"id":"x"}]');
      localStorage.setItem('moc-orders-v1', '{hỏng');
      localStorage.setItem('moc-fulfilment-v1', '{"method":"teleport"}');
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await shop.open('menu');
    await expect(shop.menuCards).toHaveCount(6);
    await expect(page.locator('#cart-count')).toHaveText('0');
    expect(errors).toEqual([]);
  });

  test('E212 [RQ10] Ghi chú chứa HTML được hiển thị như văn bản', async ({ page }) => {
    await shop.open('menu');
    await shop.menuCards.getByLabel('Xem chi tiết Espresso Mộc').click();
    const payload = '<img src=x onerror="window.hacked=true">';
    await page.getByLabel('Ghi chú riêng cho món').fill(payload);
    await page.locator('#detail-form button[type="submit"]').click();
    await expect(shop.cart.locator('.cart-options')).toContainText(payload);
    expect(await page.evaluate(() => window.hacked)).toBeUndefined();
  });
});
