import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { products } from '../../src/domain/catalog.mjs';
import {
  calculateCartTotals,
  itemKey,
  mergeOrderItems,
  normalizeCartItem,
  normalizeFulfilment,
  restoreCart,
} from '../../src/domain/shop-logic.mjs';
import { item } from '../support/fixtures.mjs';

const QTY = { message: 'Số lượng phải là số nguyên từ 1 đến 10.' };
const OPTION = { message: 'Tùy chọn thức uống không hợp lệ.' };
const TOO_MANY = { message: 'Mỗi tùy chọn món chỉ nhận tối đa 10 ly.' };
const distinctItems = (count) =>
  Array.from({ length: count }, (_, index) => item({ note: `dòng ${index}` }));

describe('Dòng món và giỏ hàng', () => {
  for (const [id, qty] of [
    ['API07', 0],
    ['API08', 11],
    ['API09', 1.5],
    ['BN04', -1],
    ['UN04', '2'],
  ])
    test(`${id} [RQ02] Từ chối số lượng ${JSON.stringify(qty)}`, () => {
      assert.throws(() => normalizeCartItem(item({ qty }), products), QTY);
    });
  for (const [id, qty] of [
    ['BN05', 1],
    ['BN06', 10],
  ])
    test(`${id} [RQ02] Chấp nhận số lượng tại biên ${qty}`, () => {
      assert.equal(normalizeCartItem(item({ qty }), products).qty, qty);
    });
  test('API10 [RQ02] Từ chối sản phẩm không tồn tại', () => {
    for (const bad of [item({ id: 'unknown' }), null, undefined])
      assert.throws(() => normalizeCartItem(bad, products), { message: 'Sản phẩm không hợp lệ.' });
  });
  test('API11 [RQ02] Từ chối size, độ ngọt hoặc lượng đá ngoài danh sách', () => {
    for (const change of [{ size: 'XL' }, { sugar: '75' }, { ice: '10' }])
      assert.throws(() => normalizeCartItem(item(change), products), OPTION);
  });
  test('UN05 [RQ02] Chấp nhận mọi tổ hợp tùy chọn hợp lệ', () => {
    for (const size of ['M', 'L'])
      for (const sugar of ['0', '50', '100'])
        for (const ice of ['0', '50', '100'])
          assert.doesNotThrow(() => normalizeCartItem(item({ size, sugar, ice }), products));
  });
  test('BN07 [RQ02] Ghi chú món 120 ký tự được chấp nhận', () => {
    assert.equal(normalizeCartItem(item({ note: 'a'.repeat(120) }), products).note.length, 120);
  });
  test('BN08 [RQ02] Ghi chú món 121 ký tự hoặc không phải chuỗi bị từ chối', () => {
    for (const note of ['a'.repeat(121), null])
      assert.throws(() => normalizeCartItem(item({ note }), products), {
        message: 'Ghi chú món tối đa 120 ký tự.',
      });
  });
  test('UN06 [RQ02] Tách một tùy chọn thành nhiều dòng không vượt được giới hạn 10 ly', () => {
    assert.throws(
      () => calculateCartTotals([item({ qty: 6 }), item({ qty: 5 })], products),
      TOO_MANY,
    );
    assert.equal(calculateCartTotals([item({ qty: 6 }), item({ qty: 4 })], products).units, 10);
  });
  test('UN07 [RQ02] Giỏ nhận tối đa 50 dòng', () => {
    assert.equal(calculateCartTotals(distinctItems(50), products).units, 50);
    for (const bad of [distinctItems(51), 'không phải mảng'])
      assert.throws(() => calculateCartTotals(bad, products), {
        message: 'Giỏ hàng không hợp lệ.',
      });
  });
  test('UN08 [RQ02] Khóa dòng món phân biệt từng tùy chọn, bỏ qua số lượng', () => {
    const base = itemKey(item());
    assert.equal(itemKey(item({ qty: 9 })), base);
    for (const change of [
      { id: 'tea' },
      { size: 'L' },
      { sugar: '0' },
      { ice: '0' },
      { note: 'x' },
    ])
      assert.notEqual(itemKey(item(change)), base);
  });
});

describe('Đặt lại đơn cũ', () => {
  test('EX08 [RQ06] Đặt lại vào giỏ trống', () => {
    assert.deepEqual(mergeOrderItems([], [item({ qty: 2 })], products), [item({ qty: 2 })]);
  });
  test('EX09 [RQ06] Gộp cùng tùy chọn và không sửa giỏ nguồn', () => {
    const cart = [item()];
    const merged = mergeOrderItems(cart, [item({ qty: 2 })], products);
    assert.deepEqual([merged.length, merged[0].qty, cart[0].qty], [1, 3, 1]);
  });
  test('EX10 [RQ06] Vượt 10 ly bị chặn, giỏ nguồn giữ nguyên', () => {
    const cart = [item({ qty: 9 })];
    assert.throws(() => mergeOrderItems(cart, [item({ qty: 2 })], products), TOO_MANY);
    assert.equal(cart[0].qty, 9);
    assert.equal(mergeOrderItems(cart, [item()], products)[0].qty, 10);
  });
  test('EX11 [RQ06] Khác size tạo dòng riêng', () => {
    assert.equal(mergeOrderItems([item()], [item({ size: 'L' })], products).length, 2);
  });
  test('EX12 [RQ06] Món không còn tồn tại bị chặn', () => {
    assert.throws(() => mergeOrderItems([], [item({ id: 'unknown' })], products));
  });
  test('UN09 [RQ06] Đơn không có món thì không đặt lại được', () => {
    for (const bad of [[], undefined])
      assert.throws(() => mergeOrderItems([], bad, products), {
        message: 'Đơn chưa có món để đặt lại.',
      });
  });
  test('UN10 [RQ06] Giỏ đầy 50 dòng từ chối dòng thứ 51', () => {
    assert.equal(mergeOrderItems(distinctItems(49), [item()], products).length, 50);
    assert.throws(() => mergeOrderItems(distinctItems(50), [item()], products), {
      message: 'Giỏ hàng vượt giới hạn 50 dòng món.',
    });
  });
});

describe('Khôi phục giỏ từ trình duyệt', () => {
  test('UN11 [RQ06] Bỏ dòng hỏng, giữ dòng hợp lệ', () => {
    const raw = [item(), null, item({ qty: 99 }), item({ id: 'tea' }), { id: 'unknown' }];
    assert.deepEqual(restoreCart(raw, products), [item(), item({ id: 'tea' })]);
  });
  test('UN12 [RQ06] Dữ liệu không phải mảng trả về giỏ rỗng', () => {
    for (const raw of [null, {}, 'x']) assert.deepEqual(restoreCart(raw, products), []);
  });
  test('UN13 [RQ06] Các dòng trùng không làm giỏ vượt 10 ly', () => {
    const cart = restoreCart([item({ qty: 8 }), item({ qty: 8 })], products);
    assert.deepEqual(cart, [item({ qty: 8 })]);
  });
});

describe('Cách nhận món', () => {
  test('EX06 [RQ05] Từ chối điểm nhận không có thật', () => {
    for (const storeId of ['unknown', undefined])
      assert.throws(() => normalizeFulfilment({ method: 'pickup', storeId }), {
        message: 'Chọn điểm nhận món hợp lệ.',
      });
  });
  test('EX07 [RQ05] Từ chối hình thức nhận không có thật', () => {
    assert.throws(() => normalizeFulfilment({ method: 'teleport' }), {
      message: 'Hình thức nhận món không hợp lệ.',
    });
  });
  test('UN14 [RQ05] Mặc định là giao hàng và không giữ điểm nhận thừa', () => {
    for (const value of [undefined, null, {}, { method: 'delivery', storeId: 'studio' }])
      assert.deepEqual(normalizeFulfilment(value), { method: 'delivery' });
  });
  test('UN15 [RQ05] Nhận cả hai điểm Studio và Garden', () => {
    for (const storeId of ['studio', 'garden'])
      assert.deepEqual(normalizeFulfilment({ method: 'pickup', storeId }), {
        method: 'pickup',
        storeId,
      });
  });
});
