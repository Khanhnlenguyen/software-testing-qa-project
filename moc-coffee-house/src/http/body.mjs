import { HttpError } from './errors.mjs';

/** Đọc thân yêu cầu dạng JSON, dừng ngay khi vượt giới hạn thay vì đọc hết rồi mới từ chối. */
export async function readJsonObject(request, { limit = 20_000 } = {}) {
  const type = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (type !== 'application/json')
    throw new HttpError(415, 'Yêu cầu phải dùng Content-Type application/json.');

  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for await (const chunk of request.body ?? []) {
    size += chunk.length;
    if (size > limit)
      throw new HttpError(413, 'Dữ liệu gửi lên vượt giới hạn.', { Connection: 'close' });
    text += decoder.decode(chunk, { stream: true });
  }

  let body;
  try {
    body = JSON.parse(text + decoder.decode());
  } catch {
    throw new HttpError(400, 'Dữ liệu JSON không hợp lệ.');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body))
    throw new HttpError(400, 'Dữ liệu gửi lên phải là một đối tượng JSON.');
  return body;
}
