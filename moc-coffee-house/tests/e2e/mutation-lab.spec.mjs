import { expect, test } from '@playwright/test';

async function openLab(page) {
  await page.goto('/dot-bien');
  await expect(page.locator('#status')).toContainText('ca đạt trên mã gốc');
}
const outcome = (page) => page.locator('#outcome');

test.describe('Phòng đột biến', () => {
  test('MT01 [RQ19] Bộ kiểm thử thật chạy xong trong trình duyệt và đạt hết', async ({ page }) => {
    await openLab(page);
    const total = await page.locator('#dots i').count();
    expect(total).toBeGreaterThanOrEqual(150);
    await expect(page.locator('#dots i.pass')).toHaveCount(total);
    await expect(page.locator('#status')).toContainText(`${total} ca đạt`);
  });

  test('MT02 [RQ19] Cấy lỗi ở ngưỡng miễn phí giao hàng thì đúng ca giá trị biên báo động', async ({
    page,
  }) => {
    await openLab(page);
    await page.getByRole('button', { name: 'Miễn phí giao hàng từ 200.000 đ' }).click();
    await expect(outcome(page).getByRole('heading')).toHaveText('Bị phát hiện');
    await expect(outcome(page)).toContainText(
      'API15 [RQ03] Miễn phí giao hàng từ đúng 200.000 đồng',
    );
    await expect(page.locator('#dots i.fail').first()).toBeVisible();
    const planted = page.locator('.mutants [aria-pressed="true"]');
    await expect(planted.locator('del')).toHaveText('>=');
    await expect(planted.locator('ins')).toHaveText('>');
    await expect(planted).toContainText('Bị phát hiện');
  });

  test('MT03 [RQ19] Chạy lại trên mã gốc xóa hết dấu vết của lỗi vừa cấy', async ({ page }) => {
    await openLab(page);
    await page.getByRole('button', { name: 'Trần giảm giá 30.000 đ' }).click();
    await expect(outcome(page).getByRole('heading')).toBeVisible();
    await page.getByRole('button', { name: 'Chạy trên mã gốc' }).click();
    await expect(page.locator('#status')).toContainText('ca đạt trên mã gốc');
    await expect(page.locator('#dots i.fail')).toHaveCount(0);
    await expect(outcome(page)).toBeEmpty();
  });

  test('MT04 [RQ19] Cấy tất cả cho kết quả khớp Stryker và giải thích từng chỗ sống sót', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openLab(page);
    await page.getByRole('button', { name: /Cấy tất cả/ }).click();
    const verdict = page.locator('#verdict');
    await expect(verdict).toBeVisible({ timeout: 90_000 });
    await expect(verdict).toContainText('Từng tệp khớp với kết quả Stryker');
    await expect(verdict).toContainText('đều tương đương với mã gốc');
    await verdict.locator('.survivors button').last().click();
    await expect(outcome(page).getByRole('heading')).toHaveText('Sống sót');
    await expect(outcome(page)).toContainText('Đây là đột biến tương đương');
  });

  test('MT05 [RQ19] Dừng giữa chừng được và chạy tiếp được', async ({ page }) => {
    await openLab(page);
    await page.locator('#sweep').click();
    await expect(page.locator('#sweep')).toHaveText('Dừng lại');
    await page.locator('#sweep').click();
    await expect(page.locator('#status')).toContainText('Đã dừng sau');
    await expect(page.locator('#sweep')).toHaveText(/Cấy tất cả/);
    await page.getByRole('button', { name: 'Giới hạn 10 ly' }).click();
    await expect(outcome(page).getByRole('heading')).toHaveText('Bị phát hiện');
  });

  test('MT06 [RQ19] Mở một dòng bằng bàn phím và chọn đột biến trong đó', async ({ page }) => {
    await openLab(page);
    const line = page.getByRole('button', { name: /^Dòng \d+, \d+ đột biến$/ }).first();
    await line.focus();
    await page.keyboard.press('Enter');
    await expect(line).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(outcome(page).getByRole('heading')).toBeVisible();
  });
});
