import { expect, test } from '@playwright/test';
import { ShopPage } from './support/shop-page.mjs';

/** Đọc màu trung bình của một vùng nhỏ trong ảnh chụp, để biết ly thật sự đã được vẽ. */
async function colorAt(page, x, y) {
  const shot = await page.screenshot({ clip: { x: x - 6, y: y - 6, width: 12, height: 12 } });
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const pen = canvas.getContext('2d');
    pen.drawImage(image, 0, 0, 1, 1);
    return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }, shot.toString('base64'));
}
const distance = (a, b) => Math.hypot(...a.map((value, index) => value - b[index]));

/** Khung đặt ly, đã cuộn vào tầm nhìn vì trên điện thoại nhỏ nó nằm dưới mép màn hình. */
async function stageBox(page) {
  const stage = page.locator('#brew-stage');
  await stage.scrollIntoViewIfNeeded();
  return stage.boundingBox();
}

/** Chọn một tùy chọn rồi đợi khung hình của đúng lựa chọn đó hiện ra. */
async function choose(page, name, value) {
  await page
    .locator(`#brew-form label:has(input[name="${name}"][value="${value}"])`)
    .dispatchEvent('click');
  const order = await page.evaluate(() => {
    const data = new FormData(document.querySelector('#brew-form'));
    return ['drink', 'size', 'sugar', 'ice'].map((field) => data.get(field)).join('-');
  });
  await expect(page.locator('#brew')).toHaveAttribute('data-shown', order);
  await page.waitForTimeout(100);
}

async function glassMiddle(page) {
  const box = await stageBox(page);
  return [box.x + box.width / 2, box.y + box.height * 0.72];
}

test.describe('Ly nước 3D', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-24T08:00:00+07:00'));
    await new ShopPage(page).open();
    await expect(page.locator('#brew')).toHaveAttribute('data-glass', 'still');
  });

  test('GL01 [RQ18] Mỗi món có màu nước riêng và khác với phông phía sau', async ({ page }) => {
    const colors = [];
    for (const drink of ['coffee', 'coldbrew', 'matcha', 'peach', 'tea']) {
      await choose(page, 'drink', drink);
      const [x, y] = await glassMiddle(page);
      const inside = await colorAt(page, x, y);
      const outside = await colorAt(page, x - 150, y);
      expect(distance(inside, outside), drink).toBeGreaterThan(25);
      for (const other of colors) expect(distance(inside, other), drink).toBeGreaterThan(25);
      colors.push(inside);
    }
  });

  test('GL02 [RQ18] Nhiều đường hơn thì lớp sữa dâng cao hơn', async ({ page }) => {
    const brightness = async (sugar) => {
      await choose(page, 'sugar', sugar);
      // Trình duyệt cuộn tới nút vừa chọn, nên phải lấy lại vị trí ly sau mỗi lần bấm.
      const box = await stageBox(page);
      let total = 0;
      // Cộng độ sáng ở nhiều độ cao vì tỉ lệ ly trong khung khác nhau giữa điện thoại và máy tính.
      for (const share of [0.55, 0.62, 0.69, 0.76])
        for (const value of await colorAt(page, box.x + box.width / 2, box.y + box.height * share))
          total += value;
      return total;
    };
    expect(await brightness('100')).toBeGreaterThan((await brightness('0')) + 100);
  });
});
