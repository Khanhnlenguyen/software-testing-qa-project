import { expect, test } from '@playwright/test';

test.describe('Phòng mất mạng', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/mat-mang');
    await expect(page.locator('#keyed .bill')).toBeVisible();
  });
  const receipts = (page, lane) => page.locator(`#${lane} .ledger li`);

  test('MN01 [RQ20] Rớt câu trả lời: giữ khóa một đơn, không giữ khóa hai đơn', async ({
    page,
  }) => {
    await expect(receipts(page, 'keyed')).toHaveCount(1);
    await expect(receipts(page, 'unkeyed')).toHaveCount(2);
    await expect(page.locator('#keyed .bill')).toHaveText('Một đơn, một lần tính tiền.');
    await expect(page.locator('#unkeyed .bill')).toHaveText(
      'Khách bị tính 230.000 đ cho một lần đặt 115.000 đ.',
    );
    await expect(page.locator('#keyed').getByRole('img')).toHaveAccessibleName(
      /máy chủ trả lại đơn cũ/,
    );
  });

  test('MN02 [RQ20] Rớt yêu cầu thì cả hai cách đều chỉ có một đơn', async ({ page }) => {
    await page.getByRole('button', { name: 'Rớt yêu cầu' }).click();
    await expect(receipts(page, 'unkeyed')).toHaveCount(1);
    await expect(receipts(page, 'keyed')).toHaveCount(1);
  });

  test('MN03 [RQ20] Một nghìn khách: giữ khóa không trùng đơn nào, tổng số khách luôn đủ', async ({
    page,
  }) => {
    await page.locator('#loss').fill('50');
    await expect(page.locator('#loss-value')).toHaveText('50%');
    await page.getByRole('button', { name: 'Cho 1.000 khách đặt đơn' }).click();
    const keyed = page.locator('#crowd-keyed');
    const unkeyed = page.locator('#crowd-unkeyed');
    await expect(keyed.locator('.big')).toHaveText('0 khách bị ghi trùng đơn', { timeout: 30_000 });
    const number = async (scope, name) =>
      Number(
        (await scope.locator('div', { hasText: name }).locator('dd').textContent()).replace(
          /\D/g,
          '',
        ),
      );
    for (const scope of [keyed, unkeyed]) {
      const sum =
        (await number(scope, 'Đặt đúng một đơn')) +
        (await number(scope, 'Không đặt được')) +
        (await number(scope, 'Bị ghi trùng đơn'));
      expect(sum).toBe(1000);
    }
    // Lý thuyết là 40,6%; khoảng này rộng hơn 6 độ lệch chuẩn nên gần như không thể trượt vì may rủi.
    const twice = await number(unkeyed, 'Bị ghi trùng đơn');
    expect(twice).toBeGreaterThan(300);
    expect(twice).toBeLessThan(510);
  });

  test('MN04 [RQ20] Dự báo lý thuyết đổi theo thanh trượt', async ({ page }) => {
    await page.locator('#loss').fill('0');
    await expect(page.locator('#theory')).toContainText('khoảng 0 người');
    await page.locator('#loss').fill('25');
    await page.locator('#retries').fill('1');
    await expect(page.locator('#theory')).toContainText('khoảng 141 người');
  });
});
