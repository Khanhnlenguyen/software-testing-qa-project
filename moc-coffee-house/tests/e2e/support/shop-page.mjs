import { expect } from '@playwright/test';

/** Page object của cửa hàng: ca kiểm thử nói bằng nghiệp vụ, không nói bằng bộ chọn CSS. */
export class ShopPage {
  constructor(page) {
    this.page = page;
    this.cart = page.getByRole('dialog', { name: /giỏ hàng/i });
    this.menuCards = page.locator('#menu-products .product-card');
    this.summary = page.locator('#checkout-summary');
    this.toast = page.locator('#toast');
    this.submit = page.locator('#place-order');
  }

  async open(view = 'home') {
    await this.page.goto(`/#${view}`);
    await expect(this.page.locator('#featured-products .product-card').first()).toBeAttached();
  }

  async quickAdd(name) {
    await this.page.locator('#menu-products').getByLabel(`Thêm ${name} size M vào giỏ`).click();
  }

  async fillCart(names) {
    await this.open('menu');
    for (const name of names) await this.quickAdd(name);
  }

  async openCart() {
    await this.page.locator('#open-cart').click();
    await expect(this.cart).toBeVisible();
  }

  async applyPromo(code) {
    await this.cart.getByLabel('Mã ưu đãi').fill(code);
    await this.cart.getByRole('button', { name: 'Áp dụng' }).click();
  }

  async choosePickup(store = 'studio') {
    await this.page.locator('label', { has: this.page.locator('[value="pickup"]') }).click();
    await this.page.locator('#pickup-store').selectOption(store);
  }

  async fillCustomer({ address = 'Địa chỉ tổng hợp số 09' } = {}) {
    await this.page.locator('#checkout-form [name="name"]').fill('Khách Kiểm Thử');
    await this.page.locator('#checkout-form [name="phone"]').fill('0900000000');
    if (address) await this.page.locator('#checkout-form [name="address"]').fill(address);
  }

  /** Đi trọn luồng đặt hàng và trả về đơn mà máy chủ xác nhận. */
  async placeOrder(names) {
    await this.fillCart(names);
    await this.page.goto('/#checkout');
    await this.fillCustomer();
    const reply = this.page.waitForResponse('**/api/orders');
    await this.submit.click();
    const order = await (await reply).json();
    await expect(this.page.locator('#success-view')).toBeVisible();
    return order;
  }

  async expectTotal(scope, amount) {
    await expect(scope.locator('.grand-total strong')).toHaveText(`${amount} đ`);
  }
}
