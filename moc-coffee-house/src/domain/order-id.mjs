/** Bảng chữ cái Crockford: bỏ I, L, O, U để người đọc không nhầm khi chép mã. */
export const ID_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const ID_LENGTH = 10;
export const ORDER_ID = /^MOC-[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/;

export const formatOrderId = (text) => `MOC-${text.slice(0, 5)}-${text.slice(5)}`;

/**
 * Hiểu mã do người dùng gõ tay: chữ thường, thiếu gạch nối, thiếu tiền tố,
 * hoặc nhầm O với 0 và I, L với 1. Trả về null nếu vẫn không phải mã hợp lệ.
 */
export function parseOrderId(input) {
  let text = String(input)
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '');
  if (text.length === ID_LENGTH + 3 && text.startsWith('MOC')) text = text.slice(3);
  const id = formatOrderId(text.replaceAll('O', '0').replace(/[IL]/g, '1'));
  return ORDER_ID.test(id) ? id : null;
}
