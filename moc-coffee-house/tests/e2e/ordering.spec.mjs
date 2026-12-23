import { expect, test } from '@playwright/test';
import { ShopPage } from './support/shop-page.mjs';

const TWO_ITEMS = ['Cà Phê Sữa Đá', 'Cold Brew Cam'];

test.describe('Luồng đặt món', () => {
  let shop;
  test.beforeEach(({ page }) => {
    shop = new ShopPage(page);
  });

  test('UI01 [RQ03] Trang ưu đãi nêu đủ ba mã và điều kiện', async ({ page }) => {
    await shop.open('offers');
    const offers = page.locator('#offers-view');
    for (const code of ['MOC10', 'CHIEU20', 'FREESHIP']) await expect(offers).toContainText(code);
    await expect(offers).toContainText('30.000');
    await expect(offers).toContainText('200.000');
  });

  test('UI02 [RQ03] MOC10 trên giỏ 100.000 đồng cho tổng 105.000 đồng', async () => {
    await shop.fillCart(TWO_ITEMS);
    await shop.openCart();
    await shop.applyPromo('moc10');
    await expect(shop.cart).toContainText('−10.000 đ');
    await expect(shop.cart).toContainText('15.000 đ');
    await shop.expectTotal(shop.cart, '105.000');
  });

  test('UI03 [RQ03] Đổi sang nhận tại quầy bỏ phí và ẩn địa chỉ', async ({ page }) => {
    await shop.fillCart(TWO_ITEMS);
    await shop.openCart();
    await shop.applyPromo('MOC10');
    await page.locator('#go-checkout').click();
    await shop.choosePickup();
    await expect(page.locator('#delivery-address-label')).toBeHidden();
    await shop.expectTotal(shop.summary, '90.000');
  });

  test('UI04 [RQ05] Đặt đơn nhận tại quầy, giao diện khớp phản hồi máy chủ', async ({ page }) => {
    await shop.fillCart(TWO_ITEMS);
    await page.goto('/#checkout');
    await shop.choosePickup('garden');
    await shop.fillCustomer({ address: '' });
    const reply = page.waitForResponse('**/api/orders');
    await shop.submit.click();
    const response = await reply;
    const order = await response.json();
    expect(response.status()).toBe(201);
    expect(order).toMatchObject({ units: 2, shipping: 0, total: 100000 });
    await expect(page.locator('#success-order')).toContainText(order.id);
    await expect(page.locator('#success-order')).toContainText('100.000 đ');
    await expect(page.locator('#cart-count')).toHaveText('0');
  });

  test('UI05 [RQ06] Lịch sử giữ đơn vừa đặt sau khi tải lại trang', async ({ page }) => {
    await shop.fillCart(TWO_ITEMS);
    await page.goto('/#checkout');
    await shop.fillCustomer();
    await shop.submit.click();
    await expect(page.locator('#success-view')).toBeVisible();
    await page.goto('/#orders');
    await page.reload();
    const card = page.locator('.history-card');
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('115.000 đ');
  });

  test('UI06 [RQ06] Đặt lại thêm đúng món và không chép ưu đãi cũ', async ({ page }) => {
    await shop.fillCart(TWO_ITEMS);
    await shop.openCart();
    await shop.applyPromo('MOC10');
    await page.locator('#go-checkout').click();
    await shop.fillCustomer();
    await shop.submit.click();
    await expect(page.locator('#success-view')).toBeVisible();
    await page.goto('/#orders');
    await page.getByRole('button', { name: /Đặt lại các món/ }).click();
    await expect(shop.cart.locator('.cart-item')).toHaveCount(2);
    await expect(shop.cart.locator('.discount')).toHaveCount(0);
    await shop.expectTotal(shop.cart, '115.000');
  });

  test('E201 [RQ02] Size L và số lượng cập nhật giá ngay trong hộp chi tiết', async ({ page }) => {
    await shop.open('menu');
    await shop.menuCards.getByLabel('Xem chi tiết Cà Phê Sữa Đá').click();
    const detail = page.locator('#product-dialog');
    await detail.getByText('L · +10.000 đ').click();
    await detail.getByLabel('Tăng số lượng').click();
    await expect(detail.locator('#detail-add-price')).toHaveText('110.000 đ');
    await detail.getByRole('button', { name: /Thêm vào giỏ/ }).click();
    await expect(shop.cart).toContainText('Size L');
    await shop.expectTotal(shop.cart, '125.000');
  });

  test('E202 [RQ02] Không tăng quá 10 ly cho một tùy chọn', async ({ page }) => {
    await shop.fillCart(['Espresso Mộc']);
    await shop.openCart();
    const plus = shop.cart.getByLabel('Tăng Espresso Mộc');
    for (let i = 0; i < 10; i++) await plus.click();
    await expect(shop.cart.locator('output')).toHaveText('10');
    await expect(page.locator('#toast')).toContainText('1 đến 10 ly');
  });

  test('E203 [RQ04] Gửi biểu mẫu trống báo lỗi từng trường và không gọi API', async ({ page }) => {
    let calls = 0;
    await page.route('**/api/orders', (route) => {
      calls++;
      return route.abort();
    });
    await shop.fillCart(['Espresso Mộc']);
    await page.goto('/#checkout');
    await shop.submit.click();
    for (const field of ['name', 'phone', 'address'])
      await expect(page.locator(`[data-error="${field}"]`)).not.toBeEmpty();
    await expect(page.locator('#checkout-form [name="name"]')).toBeFocused();
    await page.locator('#checkout-form [name="name"]').fill('An Bình');
    await expect(page.locator('[data-error="name"]')).toBeEmpty();
    expect(calls).toBe(0);
  });

  test('E204 [RQ03] Mã ưu đãi sai được báo mà không đổi tổng tiền', async () => {
    await shop.fillCart(['Espresso Mộc']);
    await shop.openCart();
    await shop.applyPromo('SAI');
    await expect(shop.cart.locator('#promo-message')).toContainText('chưa hợp lệ');
    await shop.expectTotal(shop.cart, '50.000');
  });
});

test.describe('Ưu đãi theo giỏ hàng', () => {
  /** Đặt giờ của trình duyệt theo giờ Việt Nam; máy chủ vẫn dùng giờ thật. */
  const openAt = async (page, clock) => {
    await page.clock.setFixedTime(new Date(`2026-12-23T${clock}:00+07:00`));
    const shop = new ShopPage(page);
    await shop.fillCart(['Matcha Latte', 'Matcha Latte']);
    await shop.openCart();
    return shop;
  };

  test('E213 [RQ03] Buổi chiều, giỏ trà được gợi ý CHIEU20 và áp dụng bằng một lần nhấn', async ({
    page,
  }) => {
    const shop = await openAt(page, '15:00');
    await expect(shop.cart).toContainText('CHIEU20 giúp đơn này tiết kiệm 22.000 đ');
    await shop.cart.getByRole('button', { name: 'Dùng mã này' }).click();
    await expect(shop.cart).toContainText('−22.000 đ');
    await shop.expectTotal(shop.cart, '103.000');
    await expect(shop.cart.getByRole('button', { name: 'Dùng mã này' })).toHaveCount(0);
  });

  test('E214 [RQ03] Mã hết giờ được giải thích và đơn vẫn đặt được theo giá thường', async ({
    page,
  }) => {
    const shop = await openAt(page, '17:00');
    await shop.applyPromo('CHIEU20');
    await expect(shop.cart.locator('#promo-message')).toContainText('trước 17:00');
    await shop.expectTotal(shop.cart, '125.000');
    await page.locator('#go-checkout').click();
    await shop.fillCustomer();
    await shop.submit.click();
    await expect(page.locator('#success-order')).toContainText('125.000 đ');
  });

  test('E215 [RQ03] FREESHIP chọn từ trang Ưu đãi bỏ phí giao hàng', async ({ page }) => {
    const shop = new ShopPage(page);
    await shop.fillCart(['Matcha Latte', 'Trà Đào Cam Sả']);
    await page.goto('/#offers');
    await page
      .locator('.voucher-card', { hasText: 'FREESHIP' })
      .getByRole('button', { name: /Dùng mã/ })
      .click();
    await shop.expectTotal(shop.cart, '104.000');
  });
});

test.describe('Thực đơn', () => {
  test('E205 [RQ01] Tìm không dấu, lọc nhóm và sắp xếp', async ({ page }) => {
    const shop = new ShopPage(page);
    await shop.open('menu');
    await expect(shop.menuCards).toHaveCount(6);
    await page.getByLabel('Tìm trong thực đơn').fill('tra dao');
    await expect(shop.menuCards).toHaveCount(1);
    await expect(shop.menuCards).toContainText('Trà Đào Cam Sả');
    await page.getByLabel('Tìm trong thực đơn').fill('bánh mì');
    await page.getByRole('button', { name: 'Xem tất cả thức uống' }).click();
    await page.getByLabel('Sắp xếp sản phẩm').selectOption('price-asc');
    await expect(shop.menuCards.first()).toContainText('Trà Chanh Bạc Hà');
    await page.locator('[data-category="coffee"]').click();
    await expect(shop.menuCards).toHaveCount(3);
  });

  test('E206 [RQ01] Món yêu thích còn nguyên sau khi tải lại', async ({ page }) => {
    const shop = new ShopPage(page);
    await shop.open('menu');
    await shop.menuCards.getByLabel('Lưu Matcha Latte').click();
    await page.reload();
    await page.locator('[data-category="saved"]').click();
    await expect(shop.menuCards).toHaveCount(1);
    await expect(shop.menuCards.getByLabel('Bỏ lưu Matcha Latte')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
