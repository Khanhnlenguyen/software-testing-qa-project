import { expect, test } from '@playwright/test';
import { orderProgress } from '../../src/domain/order-status.mjs';
import { ShopPage } from './support/shop-page.mjs';

test.describe('Theo dõi và hủy đơn', () => {
  let shop;
  test.beforeEach(({ page }) => {
    shop = new ShopPage(page);
  });
  const status = (page) => page.locator('.track-card h2');

  test('E216 [RQ13] Từ trang xác nhận mở được hành trình của đúng đơn vừa đặt', async ({
    page,
  }) => {
    const order = await shop.placeOrder(['Cà Phê Sữa Đá']);
    await page.getByRole('link', { name: 'Theo dõi đơn hàng' }).click();
    await expect(page).toHaveURL(new RegExp(`#track/${order.id}$`));
    await expect(status(page)).toHaveText('Đã nhận đơn');
    await expect(page.locator('.timeline li')).toHaveCount(4);
    await expect(page.locator('.track-summary')).toContainText('1 × Cà Phê Sữa Đá');
  });

  test('E217 [RQ13] Hủy đơn mới, lịch sử và lần mở sau đều thấy đã hủy', async ({ page }) => {
    const order = await shop.placeOrder(['Cà Phê Sữa Đá']);
    await page.goto(`/#track/${order.id}`);
    await page.getByRole('button', { name: 'Hủy đơn này' }).click();
    await expect(status(page)).toHaveText('Đã hủy');
    await expect(page.getByRole('button', { name: 'Hủy đơn này' })).toHaveCount(0);
    await page.goto('/#orders');
    await page.reload();
    await expect(page.locator('.order-badge')).toHaveText('Đã hủy');
    await page.locator('#order-history').getByRole('link', { name: 'Theo dõi đơn' }).click();
    await expect(status(page)).toHaveText('Đã hủy');
  });

  test('E218 [RQ13] Trang tự cập nhật khi đơn tới mốc kế tiếp, không cần tải lại', async ({
    page,
  }) => {
    const order = await shop.placeOrder(['Cà Phê Sữa Đá']);
    let calls = 0;
    // Máy chủ giả lập đồng hồ: lần đầu còn 1 giây tới mốc pha chế, lần sau đã qua mốc.
    await page.route(`**/api/orders/${order.id}`, async (route) => {
      calls++;
      const createdAt = new Date(Date.now() - 29_000).toISOString();
      const now = new Date(Date.now() + (calls === 1 ? 0 : 5_000));
      const progress = orderProgress({ createdAt, fulfilment: order.fulfilment }, now);
      await route.fulfill({ json: { ...order, createdAt, ...progress } });
    });
    await page.goto(`/#track/${order.id}`);
    await expect(status(page)).toHaveText('Đã nhận đơn');
    await expect(status(page)).toHaveText('Đang pha chế');
    await expect(page.getByRole('button', { name: 'Hủy đơn này' })).toHaveCount(0);
    expect(calls).toBe(2);
  });

  test('E219 [RQ13] Bấm hủy đúng lúc quầy vừa pha thì được báo và thấy trạng thái mới', async ({
    page,
  }) => {
    const order = await shop.placeOrder(['Cà Phê Sữa Đá']);
    await page.goto(`/#track/${order.id}`);
    await expect(page.getByRole('button', { name: 'Hủy đơn này' })).toBeVisible();
    await page.route(`**/api/orders/${order.id}/cancel`, (route) =>
      route.fulfill({ status: 409, json: { message: 'Đơn đã được pha chế nên không thể hủy.' } }),
    );
    await page.getByRole('button', { name: 'Hủy đơn này' }).click();
    await expect(shop.toast).toHaveText('Đơn đã được pha chế nên không thể hủy.');
    await expect(status(page)).toBeVisible();
  });

  test('E220 [RQ13] Gõ mã viết thường, thiếu gạch nối vẫn tìm đúng đơn', async ({ page }) => {
    const order = await shop.placeOrder(['Cà Phê Sữa Đá']);
    await page.goto('/#track');
    await page.getByLabel('Mã đơn hàng').fill(order.id.toLowerCase().replaceAll('-', ' '));
    await page.getByRole('button', { name: 'Xem hành trình' }).click();
    await expect(page.locator('.track-card')).toContainText(order.id);
  });

  test('E221 [RQ13] Mã sai dạng và mã không tồn tại được báo khác nhau', async ({ page }) => {
    await page.goto('/#track');
    await page.getByLabel('Mã đơn hàng').fill('MOC-123');
    await page.getByRole('button', { name: 'Xem hành trình' }).click();
    await expect(page.locator('#track-error')).toContainText('10 ký tự');
    await page.getByLabel('Mã đơn hàng').fill('MOC-00000-00000');
    await page.getByRole('button', { name: 'Xem hành trình' }).click();
    await expect(page.locator('#track-result')).toContainText('Không tìm thấy đơn hàng');
    await expect(page.locator('#track-error')).toBeEmpty();
  });
});
