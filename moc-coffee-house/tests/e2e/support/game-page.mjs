import { expect } from '@playwright/test';

/** Page object của trò chơi Săn lỗi. */
export class GamePage {
  constructor(page) {
    this.page = page;
    this.log = page.locator('.log tbody tr');
    this.victory = page.locator('.victory');
  }

  /** `variant` cố định lỗi được giấu, để ca kiểm thử không phụ thuộc may rủi. */
  async open(level, { variant = 0 } = {}) {
    await this.page.addInitScript((index) => {
      Math.random = () => index / 100;
    }, variant);
    await this.page.goto(`/san-loi#${level}`);
    await expect(this.page.locator('.level-head h2')).toBeVisible();
  }

  async fill(inputs) {
    for (const [label, value] of Object.entries(inputs)) {
      const group = this.page.getByRole('group', { name: label });
      if (await group.count()) await group.getByRole('radio', { name: value, exact: true }).check();
      else await this.page.getByLabel(label, { exact: true }).fill(value);
    }
  }

  async play(inputs, expected) {
    await this.fill({ ...inputs, 'Kết quả đúng theo đặc tả': expected });
    await this.page.getByRole('button', { name: 'Chạy ca này' }).click();
  }

  async designMode() {
    await this.page.getByRole('button', { name: 'Thiết kế bộ ca' }).click();
  }

  async addCase(inputs) {
    await this.fill(inputs);
    await this.page.getByRole('button', { name: 'Thêm ca' }).click();
  }

  async grade() {
    await this.page.getByRole('button', { name: /^Chạy \d+ ca trên/ }).click();
  }
}
