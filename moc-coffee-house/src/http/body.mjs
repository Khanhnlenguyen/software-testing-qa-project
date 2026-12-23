import { HttpError } from './errors.mjs';

export async function readJsonObject(req, { limit = 20_000 } = {}) {
  const type = String(req.headers['content-type'] ?? '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  if (type !== 'application/json')
    throw new HttpError(415, 'Yêu cầu phải dùng Content-Type application/json.');

  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit)
      throw new HttpError(413, 'Dữ liệu gửi lên vượt giới hạn.', { Connection: 'close' });
    chunks.push(chunk);
  }

  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'Dữ liệu JSON không hợp lệ.');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body))
    throw new HttpError(400, 'Dữ liệu gửi lên phải là một đối tượng JSON.');
  return body;
}
