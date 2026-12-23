import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { products } from '../../src/domain/catalog.mjs';
import { normalizePromo } from '../../src/domain/promotions.mjs';
import { calculateCartTotals } from '../../src/domain/shop-logic.mjs';
import { item, pickup } from '../support/fixtures.mjs';

const totals = (items, promo, fulfilment) =>
  calculateCartTotals(items, products, promo, fulfilment);

describe('Tính giá, ưu đãi và phí giao hàng', () => {
  test('API04 [RQ02] Size M đúng giá niêm yết', () => {
    const t = totals([item()]);
    assert.deepEqual([t.subtotal, t.shipping, t.total], [45000, 15000, 60000]);
  });
  test('API05 [RQ02] Size L cộng 10.000 đồng', () => {
    const t = totals([item({ size: 'L' })]);
    assert.deepEqual([t.lines[0].unitPrice, t.subtotal, t.total], [55000, 55000, 70000]);
  });
  test('API06 [RQ02] Số lượng 10 được chấp nhận', () => {
    const t = totals([item({ qty: 10 })]);
    assert.deepEqual([t.units, t.subtotal, t.shipping], [10, 450000, 0]);
  });
  test('API12 [RQ03] MOC10 giảm 10% khi dưới trần', () => {
    const t = totals([item({ qty: 2 })], 'moc10');
    assert.deepEqual([t.discount, t.total, t.promo], [9000, 96000, 'MOC10']);
  });
  test('API13 [RQ03] MOC10 không vượt trần 30.000 đồng', () => {
    const t = totals([item({ qty: 10 })], 'MOC10');
    assert.deepEqual([t.discount, t.total], [30000, 420000]);
  });
  test('API14 [RQ03] Từ chối mã ưu đãi sai', () => {
    assert.throws(() => totals([item()], 'WRONG'), {
      name: 'BusinessRuleError',
      message: 'Mã ưu đãi không hợp lệ.',
    });
  });
  test('API15 [RQ03] Miễn phí giao hàng từ đúng 200.000 đồng', () => {
    const t = totals([item({ id: 'matcha', qty: 3 }), item({ id: 'espresso' })]);
    assert.deepEqual([t.subtotal, t.shipping], [200000, 0]);
  });
  test('API16 [RQ03] Tính phí giao hàng khi tiền hàng là 195.000 đồng', () => {
    const t = totals([item({ id: 'matcha', qty: 3 }), item({ id: 'tea' })]);
    assert.deepEqual([t.subtotal, t.shipping], [195000, 15000]);
  });
  test('EX01 [RQ03] Nhận tại quầy không tính phí với 1 ly', () => {
    const t = totals([item()], '', pickup);
    assert.deepEqual([t.shipping, t.total], [0, 45000]);
  });
  test('EX02 [RQ03] Nhận tại quầy kết hợp MOC10', () => {
    const t = totals([item()], 'MOC10', pickup);
    assert.deepEqual([t.discount, t.total], [4500, 40500]);
  });
  test('EX03 [RQ03] Giao hàng vẫn tính phí khi dưới ngưỡng', () => {
    assert.equal(totals([item()], '', { method: 'delivery' }).shipping, 15000);
  });
  test('BN09 [RQ03] Chuẩn hóa mã có khoảng trắng và chữ thường', () => {
    assert.equal(totals([item()], ' moc10 ').discount, 4500);
  });
  test('BN10 [RQ03] Giảm giá chạm đúng trần khi tiền hàng 300.000 đồng', () => {
    const t = totals([item({ id: 'tea', qty: 10 })], 'MOC10');
    assert.deepEqual([t.subtotal, t.discount, t.total], [300000, 30000, 270000]);
  });
  test('BN11 [RQ03] Ngưỡng miễn phí xét trên tiền hàng trước giảm', () => {
    const t = totals([item({ qty: 2 }), item({ id: 'coldbrew', qty: 2 })], 'MOC10');
    assert.deepEqual([t.subtotal, t.shipping, t.total], [200000, 0, 180000]);
  });
  test('BN12 [RQ03] Tiền hàng 190.000 đồng vẫn tính phí', () => {
    const t = totals([item({ id: 'espresso', qty: 2 }), item({ id: 'tea', qty: 4 })]);
    assert.deepEqual([t.subtotal, t.shipping], [190000, 15000]);
  });
  test('UN01 [RQ03] Giỏ rỗng không phát sinh phí giao hàng', () => {
    const t = totals([]);
    assert.deepEqual([t.units, t.shipping, t.total, t.promo], [0, 0, 0, '']);
  });
  test('UN02 [RQ03] Mã ưu đãi phải là chuỗi', () => {
    assert.throws(() => totals([item()], ['MOC10']), { message: 'Mã ưu đãi không hợp lệ.' });
  });
  test('UN35 [RQ03] Không nhập mã thì không có ưu đãi', () => {
    assert.equal(normalizePromo(), '');
  });
  test('UN03 [RQ02] Mỗi dòng trả đủ tên, đơn giá và thành tiền', () => {
    const [line] = totals([item({ size: 'L', qty: 3, note: ' ít ngọt ' })]).lines;
    assert.deepEqual(line, {
      id: 'coffee',
      size: 'L',
      sugar: '50',
      ice: '100',
      note: 'ít ngọt',
      qty: 3,
      name: 'Cà Phê Sữa Đá',
      category: 'coffee',
      unitPrice: 55000,
      lineTotal: 165000,
    });
  });
});
