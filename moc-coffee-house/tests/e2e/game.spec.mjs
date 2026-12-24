import { expect, test } from '@playwright/test';
import { GamePage } from './support/game-page.mjs';

test.describe('Trò chơi Săn lỗi', () => {
  let game;
  test.beforeEach(({ page }) => {
    game = new GamePage(page);
  });

  test('GM01 [RQ15] Tìm ra lỗi nhận 11 ly, được ba sao và ghim tiêu bản', async ({ page }) => {
    await game.open('so-luong', { variant: 0 });
    await game.play({ 'Số ly': '10' }, 'Nhận');
    await expect(game.log.last()).toContainText('Khớp đặc tả');
    await game.play({ 'Số ly': '11' }, 'Từ chối');
    await expect(game.log.last()).toContainText('Phát hiện lỗi');
    await expect(game.victory).toContainText('Nhận cả 11 ly');
    await expect(game.victory.getByRole('img', { name: '3 trên 3 sao' })).toBeVisible();
    await expect(page.locator('#cabinet .pinned')).toHaveCount(1);
  });

  test('GM02 [RQ15] Đoán sai kết quả mong đợi thì không được tính và mất một sao', async ({
    page,
  }) => {
    await game.open('so-luong', { variant: 0 });
    await game.play({ 'Số ly': '11' }, 'Nhận');
    await expect(game.log.last()).toContainText('Bạn đọc nhầm đặc tả');
    await expect(game.log.last()).toContainText('Đang che');
    await expect(page.getByRole('alert').filter({ hasText: 'chưa đúng đặc tả' })).toBeVisible();
    await game.play({ 'Số ly': '11' }, 'Từ chối');
    await expect(game.victory.getByRole('img', { name: '2 trên 3 sao' })).toBeVisible();
  });

  test('GM03 [RQ15] Chế độ thiết kế chấm điểm như kiểm thử đột biến', async ({ page }) => {
    await game.open('phi-giao-hang');
    await game.designMode();
    await game.addCase({ 'Tiền hàng': '200000' });
    await game.grade();
    await expect(page.locator('.grade')).toContainText('50%');
    await expect(page.locator('.matrix')).toContainText('vẫn đang lẩn trốn');
    await game.addCase({ 'Tiền hàng': '199000' });
    await game.grade();
    await expect(page.locator('.grade')).toContainText('100%');
    await expect(page.locator('.grade').getByRole('img', { name: '3 trên 3 sao' })).toBeVisible();
  });

  test('GM04 [RQ15] Tiến độ còn nguyên sau khi tải lại và xóa được', async ({ page }) => {
    await game.open('trum-cuoi', { variant: 0 });
    await game.play({ 'Tiền hàng': '200000', 'Dùng MOC10': 'Có' }, '180000');
    await expect(game.victory).toBeVisible();
    await page.reload();
    await expect(page.locator('#score')).toContainText('3/30');
    await expect(page.locator('#cabinet .pinned')).toHaveCount(1);
    await page.getByRole('button', { name: /Xóa tiến độ/ }).click();
    await expect(page.locator('#score')).toContainText('0/30');
    await page.reload();
    await expect(page.locator('#cabinet .pinned')).toHaveCount(0);
  });

  test('GM05 [RQ15] Nhập thiếu hoặc ngoài miền được nhắc và không tốn lượt', async ({ page }) => {
    await game.open('so-luong');
    await page.getByRole('button', { name: 'Chạy ca này' }).click();
    await expect(page.locator('#form-error')).toContainText('kết quả bạn mong đợi');
    await game.play({ 'Số ly': '999' }, 'Nhận');
    await expect(page.locator('#form-error')).toContainText('từ -5 đến 30');
    await expect(game.log).toHaveCount(0);
  });

  test('GM06 [RQ15] Chơi trọn một màn chỉ bằng bàn phím', async ({ page }) => {
    await game.open('phi-giao-hang', { variant: 0 });
    await page.getByLabel('Tiền hàng').focus();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('200000');
    await page.keyboard.press('Tab');
    await page.keyboard.type('0');
    await page.keyboard.press('Enter');
    await expect(game.victory).toContainText('Đúng 200.000 đồng vẫn thu phí');
  });

  test('GM07 [RQ15] Chuyển màn bằng danh sách và nút màn tiếp theo', async ({ page }) => {
    await game.open('trum-cuoi');
    await expect(page.locator('.level-head h2')).toContainText('Trùm cuối');
    await page.locator('#levels li:not(.daily) a').first().click();
    await expect(page.locator('.level-head h2')).toHaveText('Mười ly là đủ');
    await game.play({ 'Số ly': '11' }, 'Từ chối');
    await page.getByRole('link', { name: /Màn tiếp theo/ }).click();
    await expect(page.locator('.level-head h2')).toHaveText('Ngưỡng miễn phí');
  });

  test('GM08 [RQ15] Lỗi của ngày: ai cũng gặp cùng một lỗi, bắt được thì tính chuỗi ngày', async ({
    page,
  }) => {
    // 24/12/2026 là ngày số 1: màn "Hủy đơn đúng lúc", biến thể hủy được đơn đã hoàn tất.
    await page.clock.setFixedTime(new Date('2026-12-24T09:00:00+07:00'));
    await page.goto('/san-loi#hom-nay');
    await expect(page.locator('.technique')).toContainText('Lỗi của ngày số 1');
    const game = new GamePage(page);
    await game.play({ 'Đơn đang ở': 'Hoàn tất', 'Thao tác': 'Hủy đơn' }, 'Hoàn tất');
    await expect(page.locator('.victory h3')).toHaveText('Hủy được đơn hoàn tất');
    await expect(page.locator('.daily')).toContainText('Chuỗi 1 ngày');
    await page.clock.setFixedTime(new Date('2026-12-25T00:00:01+07:00'));
    await page.reload();
    await expect(page.locator('.technique')).toContainText('Lỗi của ngày số 2');
    await expect(page.locator('.daily')).toContainText('Chuỗi 1 ngày, chơi để giữ');
    await page.clock.setFixedTime(new Date('2026-12-26T00:00:01+07:00'));
    await page.reload();
    await expect(page.locator('.daily')).toContainText('Ai cũng gặp cùng một lỗi');
  });
});
