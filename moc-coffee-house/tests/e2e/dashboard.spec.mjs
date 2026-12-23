import { expect, test } from '@playwright/test';

test.describe('Trang Chất lượng', () => {
  let data;
  test.beforeEach(async ({ page, request }) => {
    data = await (await request.get('/data/quality.json')).json();
    await page.goto('/chat-luong');
    await expect(page.locator('#explorer-rows tr').first()).toBeVisible();
  });
  const vi = (value, digits = 0) =>
    new Intl.NumberFormat('vi-VN', { maximumFractionDigits: digits }).format(value);

  test('QD01 [RQ16] Các con số đầu trang khớp dữ liệu đo', async ({ page }) => {
    const tiles = page.locator('#tiles');
    await expect(tiles).toContainText(vi(data.cases.length));
    await expect(tiles).toContainText(`${vi(data.coverage.total.lines, 1)}%`);
    await expect(tiles).toContainText(`${vi(data.mutation.score, 1)}%`);
  });

  test('QD02 [RQ16] Bảng truy vết phủ mọi yêu cầu và cộng đúng số ca', async ({ page }) => {
    const rows = page.locator('#heatmap tbody tr');
    await expect(rows).toHaveCount(Object.keys(data.requirements).length);
    const totals = await rows.locator('td:last-child').allTextContents();
    expect(totals.map(Number).reduce((sum, value) => sum + value, 0)).toBe(data.cases.length);
    expect(totals.map(Number).every((value) => value > 0)).toBe(true);
  });

  test('QD03 [RQ16] Lọc danh sách ca theo từ khóa không dấu, tầng và yêu cầu', async ({ page }) => {
    const rows = page.locator('#explorer-rows tr');
    await page.getByLabel('Tìm ca kiểm thử').fill('huy don');
    await expect(rows.first()).toContainText(/[Hh]ủy/);
    await page.getByLabel('Tầng', { exact: true }).selectOption('E2E');
    const visible = await rows.allTextContents();
    expect(visible.length).toBeGreaterThan(0);
    expect(visible.every((text) => text.includes('E2E'))).toBe(true);
    await page.getByLabel('Tìm ca kiểm thử').fill('không thể có chuỗi này');
    await expect(page.locator('#explorer-count')).toContainText('0 ca');
  });

  test('QD04 [RQ16] Nhấn một ô truy vết thì danh sách lọc đúng ô đó', async ({ page }) => {
    const expected = data.cases.filter(
      (entry) => entry.requirement === 'RQ13' && entry.level === 'API',
    ).length;
    await page.getByRole('button', { name: `RQ13, tầng API: ${expected} ca` }).click();
    await expect(page.locator('#explorer-count')).toContainText(`${expected} ca`);
    await expect(page.getByLabel('Yêu cầu', { exact: true })).toHaveValue('RQ13');
  });

  test('QD05 [RQ16] Chuyển giữa thư viện gốc và bản sửa', async ({ page }) => {
    const defective = data.library.functions
      .flatMap((entry) => entry.cases)
      .filter((x) => x.defect);
    const broken = page.locator('#library .cell.bad');
    await expect(broken).toHaveCount(defective.length);
    await page.getByRole('button', { name: 'Bản sửa' }).click();
    await expect(broken).toHaveCount(0);
  });

  test('QD06 [RQ16] Đưa chuột hoặc bàn phím vào cột đều thấy số liệu', async ({ page }) => {
    const bar = page.locator('#pyramid [data-tip]').first();
    await bar.focus();
    await expect(page.locator('#tooltip')).toBeVisible();
    await expect(page.locator('#tooltip')).toContainText('ca');
    await page.keyboard.press('Escape');
    await expect(page.locator('#tooltip')).toBeHidden();
  });
});
