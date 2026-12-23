/** Các hằng số nghiệp vụ dùng chung cho trình duyệt, máy chủ và bộ kiểm thử. */
export const RULES = Object.freeze({
  sizes: Object.freeze(['M', 'L']),
  levels: Object.freeze(['0', '50', '100']),
  sizeLSurcharge: 10_000,
  minQty: 1,
  maxQty: 10,
  maxLines: 50,
  itemNoteMax: 120,
  shippingFee: 15_000,
  freeShippingFrom: 200_000,
  stores: Object.freeze(['studio', 'garden']),
  nameMin: 2,
  nameMax: 80,
  addressMin: 10,
  addressMax: 250,
  orderNoteMax: 200,
  phonePattern: /^0\d{9}$/,
});
