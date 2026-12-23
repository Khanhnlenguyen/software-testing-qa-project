import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { products } from '../../src/domain/catalog.mjs';
import { foldVietnamese, selectProducts } from '../../src/domain/product-search.mjs';

const ids = (options) => selectProducts(products, options).map((product) => product.id);

describe('Tìm kiếm và sắp xếp thực đơn', () => {
  test('UN23 [RQ01] Bỏ dấu tiếng Việt, kể cả chữ đ', () => {
    assert.equal(foldVietnamese('Trà ĐÀO Cam Sả'), 'tra dao cam sa');
  });
  test('UN24 [RQ01] Tìm không dấu và có dấu cho cùng kết quả', () => {
    assert.deepEqual(ids({ query: 'dao' }), ['peach']);
    assert.deepEqual(ids({ query: '  Đào  ' }), ['peach']);
  });
  test('UN25 [RQ01] Lọc theo nhóm và món đã lưu', () => {
    assert.deepEqual(ids({ category: 'tea' }), ['matcha', 'peach', 'tea']);
    assert.deepEqual(ids({ category: 'saved', saved: new Set(['tea']) }), ['tea']);
    assert.deepEqual(ids({ category: 'saved' }), []);
  });
  test('UN26 [RQ01] Sắp xếp theo giá và tên', () => {
    const pricesOf = (sort) => selectProducts(products, { sort }).map(({ price }) => price);
    assert.deepEqual(pricesOf('price-asc'), [30000, 35000, 45000, 49000, 55000, 55000]);
    assert.deepEqual(pricesOf('price-desc'), [55000, 55000, 49000, 45000, 35000, 30000]);
    const byName = ['coffee', 'coldbrew', 'espresso', 'matcha', 'tea', 'peach'];
    const shuffled = [...products].reverse();
    assert.deepEqual(
      selectProducts(shuffled, { sort: 'name' }).map(({ id }) => id),
      byName,
    );
  });
  test('UN27 [RQ01] Sắp xếp không làm đổi danh mục gốc', () => {
    const before = products.map((product) => product.id);
    ids({ sort: 'price-desc' });
    assert.deepEqual(ids(), before);
  });
  test('UN28 [RQ01] Từ khóa không khớp trả về danh sách rỗng', () => {
    assert.deepEqual(ids({ query: 'bánh mì' }), []);
  });
});
