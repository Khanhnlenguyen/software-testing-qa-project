import { formatOrderId, ID_ALPHABET, ID_LENGTH } from '../domain/order-id.mjs';

async function sha256(text) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

/**
 * Mã đơn được suy ra từ khóa giao dịch, nên gửi lại cùng khóa luôn trỏ về đúng một đơn
 * mà không cần bộ đếm chung giữa các máy chủ. 10 ký tự tương đương 50 bit nên không đoán được.
 */
export async function orderIdFrom(key) {
  const bytes = await sha256(`order:${key}`);
  return formatOrderId(
    Array.from(bytes.slice(0, ID_LENGTH), (byte) => ID_ALPHABET[byte % ID_ALPHABET.length]).join(
      '',
    ),
  );
}

/** Dấu vân tay để phát hiện cùng khóa khác nội dung mà không phải lưu dữ liệu cá nhân. */
export async function fingerprintOf(key, request) {
  const bytes = await sha256(`${key}\n${JSON.stringify(request)}`);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}
