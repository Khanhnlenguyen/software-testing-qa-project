import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { validateCustomer } from '../../src/domain/shop-logic.mjs';
import { customer, pickup } from '../support/fixtures.mjs';

const errorsOf = (overrides, fulfilment) =>
  Object.keys(validateCustomer(customer(overrides), fulfilment).errors);

describe('Thông tin khách hàng', () => {
  test('API17 [RQ04] Dữ liệu tổng hợp hợp lệ, khoảng trắng đầu cuối được cắt', () => {
    const result = validateCustomer(customer({ name: '  Nguyễn An  ' }));
    assert.equal(result.valid, true);
    assert.equal(result.value.name, 'Nguyễn An');
  });
  for (const [id, length, valid] of [
    ['BN13', 1, false],
    ['BN14', 2, true],
    ['BN15', 80, true],
    ['BN16', 81, false],
  ])
    test(`${id} [RQ04] Họ tên ${length} ký tự ${valid ? 'hợp lệ' : 'bị từ chối'}`, () => {
      assert.deepEqual(errorsOf({ name: 'a'.repeat(length) }), valid ? [] : ['name']);
    });
  for (const [id, phone] of [
    ['API18', '091234567'],
    ['BN17', '1900000000'],
    ['BN19', '09000000000'],
    ['BN20', '09abcdefgh'],
    ['UN16', '+84900000000'],
    ['UN34', '10900000000'],
  ])
    test(`${id} [RQ04] Từ chối số điện thoại ${phone}`, () => {
      assert.deepEqual(errorsOf({ phone }), ['phone']);
    });
  for (const [id, length, valid] of [
    ['UN17', 9, false],
    ['UN18', 10, true],
    ['UN19', 250, true],
    ['UN20', 251, false],
  ])
    test(`${id} [RQ04] Địa chỉ ${length} ký tự ${valid ? 'hợp lệ' : 'bị từ chối'}`, () => {
      assert.deepEqual(errorsOf({ address: 'a'.repeat(length) }), valid ? [] : ['address']);
    });
  test('BN21 [RQ04] Ghi chú đơn 200 ký tự hợp lệ', () => {
    assert.deepEqual(errorsOf({ note: 'a'.repeat(200) }), []);
  });
  test('BN22 [RQ04] Ghi chú đơn 201 ký tự bị từ chối', () => {
    const { errors } = validateCustomer(customer({ note: 'a'.repeat(201) }));
    assert.deepEqual(errors, { note: 'Ghi chú đơn tối đa 200 ký tự.' });
  });
  test('EX04 [RQ04] Nhận tại quầy không bắt buộc địa chỉ', () => {
    assert.deepEqual(errorsOf({ address: '' }, pickup), []);
    assert.deepEqual(errorsOf({ address: 'a'.repeat(251) }, pickup), ['address']);
  });
  test('EX05 [RQ04] Giao hàng thiếu địa chỉ bị chặn', () => {
    assert.deepEqual(errorsOf({ address: '' }), ['address']);
  });
  test('UN21 [RQ04] Đối tượng hoặc mảng không được ép thành họ tên', () => {
    for (const name of [{ first: 'An' }, ['An', 'Bình'], 12345])
      assert.deepEqual(errorsOf({ name }), ['name']);
  });
  test('UN22 [RQ04] Thiếu toàn bộ thông tin trả lỗi cho từng trường bắt buộc', () => {
    for (const missing of [undefined, null, {}]) {
      const result = validateCustomer(missing);
      assert.equal(result.valid, false);
      assert.deepEqual(result.errors, {
        name: 'Nhập họ tên từ 2 đến 80 ký tự.',
        phone: 'Nhập 10 chữ số, bắt đầu bằng 0.',
        address: 'Nhập địa chỉ từ 10 đến 250 ký tự.',
      });
    }
  });
});
