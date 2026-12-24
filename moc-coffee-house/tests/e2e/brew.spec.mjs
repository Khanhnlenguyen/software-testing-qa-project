import { expect, test } from '@playwright/test';
import { ShopPage } from './support/shop-page.mjs';

const AFTERNOON = new Date('2026-12-24T15:00:00+07:00');
const MORNING = new Date('2026-12-24T08:00:00+07:00');

/** Quầy pha trên trang chủ. */
class BrewBar {
  constructor(page) {
    this.page = page;
    this.form = page.getByRole('form', { name: 'Quầy pha' });
    this.section = page.locator('#brew');
    this.readout = page.locator('#brew-readout');
    this.price = page.locator('#brew-price');
  }
  async open(now = MORNING) {
    await this.page.clock.setFixedTime(now);
    await new ShopPage(this.page).open();
    await expect(this.section).not.toHaveAttribute('data-glass', 'loading');
  }
  async choose(...labels) {
    for (const label of labels) {
      const [group, name] = label;
      await this.form
        .getByRole('group', { name: group })
        .locator('label', { hasText: name })
        .first()
        .click();
    }
  }
}

test.describe('Quầy pha', () => {
  test('BW01 [RQ18] Đổi tùy chọn thì giá, lượng nước và mực nước đổi theo', async ({ page }) => {
    const bar = new BrewBar(page);
    await bar.open();
    await expect(page.locator('#brew-name')).toHaveText('Cà Phê Sữa Đá');
    await expect(bar.price).toHaveText('45.000 đ');
    await expect(bar.readout).toHaveText('230 ml nước, 6 viên đá. Mực nước dâng tới 9,5 cm.');
    await bar.choose(['Cỡ ly', 'L'], ['Lượng đá', 'Ít']);
    await expect(bar.price).toHaveText('55.000 đ');
    await expect(bar.readout).toHaveText('322 ml nước, 4 viên đá. Mực nước dâng tới 10,2 cm.');
    await bar.choose(['Thức uống', 'Espresso Mộc'], ['Lượng đá', 'Không']);
    await expect(bar.price).toHaveText('45.000 đ');
    await expect(bar.readout).toHaveText('90 ml nước, uống nóng.');
  });

  test('BW02 [RQ18] Món thêm từ quầy pha giữ đúng mọi tùy chọn trong giỏ', async ({ page }) => {
    const shop = new ShopPage(page);
    const bar = new BrewBar(page);
    await bar.open();
    await bar.choose(
      ['Thức uống', 'Matcha Latte'],
      ['Cỡ ly', 'L'],
      ['Độ ngọt', '100%'],
      ['Lượng đá', 'Ít'],
    );
    await bar.form.getByRole('button', { name: /Thêm vào giỏ/ }).click();
    await expect(shop.toast).toHaveText('Đã thêm 1 Matcha Latte vào giỏ.');
    await shop.openCart();
    await expect(shop.cart.locator('.cart-options')).toHaveText('Size L · 100% ngọt · 50% đá');
    await shop.expectTotal(shop.cart, '80.000');
  });

  test('BW03 [RQ18] Món gợi ý và lời chào theo giờ Việt Nam', async ({ page }) => {
    await new BrewBar(page).open(AFTERNOON);
    await expect(page.locator('#brew-greeting')).toContainText('CHIEU20');
    await expect(page.locator('#brew-name')).toHaveText('Matcha Latte');
  });

  test('BW04 [RQ18] Không có WebGL thì hiện ảnh món và vẫn đặt được', async ({ page }) => {
    await page.addInitScript(() => {
      delete HTMLCanvasElement.prototype.transferControlToOffscreen;
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    const bar = new BrewBar(page);
    await bar.open();
    await expect(bar.section).toHaveAttribute('data-glass', 'photo');
    await expect(page.getByRole('img', { name: 'Cà Phê Sữa Đá' }).first()).toBeVisible();
    await bar.choose(['Thức uống', 'Trà Đào Cam Sả']);
    await expect(page.locator('#brew-photo')).toHaveAttribute('src', '/assets/peach.webp');
    await bar.form.getByRole('button', { name: /Thêm vào giỏ/ }).click();
    await expect(page.locator('#cart-count')).toHaveText('1');
  });

  test('BW05 [RQ18] Chọn món, tùy chọn và khuấy được chỉ bằng bàn phím', async ({ page }) => {
    const bar = new BrewBar(page);
    await bar.open();
    await page.locator('#brew-form input[name="drink"]:checked').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#brew-name')).toHaveText('Cold Brew Cam');
    await page.locator('#brew-form input[name="size"]:checked').focus();
    await page.keyboard.press('ArrowRight');
    await expect(bar.price).toHaveText('65.000 đ');
    await page.locator('#brew-stir').focus();
    await page.keyboard.press('Enter');
    await page.locator('#brew-sound').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#brew-sound')).toHaveAttribute('aria-pressed', 'true');
  });

  test('BW06 [RQ18] Worker vẽ ly không mở được thì chuyển về luồng chính', async ({ page }) => {
    await page.route('**/js/brew-worker.js', (route) => route.abort());
    const bar = new BrewBar(page);
    await bar.open();
    // Trình duyệt không có WebGL thì đi tiếp tới bước dự phòng cuối cùng là ảnh món.
    await expect(bar.section).toHaveAttribute('data-glass', /still|photo/);
    await bar.choose(['Cỡ ly', 'L']);
    await expect(bar.price).toHaveText('55.000 đ');
  });
});
