/** Dữ liệu tổng hợp dùng chung. Không dùng thông tin của người thật. */
export const item = (overrides = {}) => ({
  id: 'coffee',
  size: 'M',
  sugar: '50',
  ice: '100',
  note: '',
  qty: 1,
  ...overrides,
});

export const customer = (overrides = {}) => ({
  name: 'Khách Kiểm Thử',
  phone: '0900000000',
  address: 'Địa chỉ tổng hợp số 09',
  note: '',
  ...overrides,
});

export const order = (overrides = {}) => ({
  customer: customer(),
  items: [item({ qty: 2 })],
  promo: 'MOC10',
  ...overrides,
});

export const pickup = Object.freeze({ method: 'pickup', storeId: 'studio' });
