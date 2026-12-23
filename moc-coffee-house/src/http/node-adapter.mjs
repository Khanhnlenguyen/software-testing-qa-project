import { Readable } from 'node:stream';

const BODYLESS = new Set(['GET', 'HEAD']);

/** Chuyển yêu cầu của node:http sang Request chuẩn web. */
export function toWebRequest(req, url) {
  const hasBody = !BODYLESS.has(req.method);
  return new Request(url, {
    method: req.method,
    headers: Object.entries(req.headers),
    ...(hasBody && { body: Readable.toWeb(req), duplex: 'half' }),
  });
}

export async function sendWebResponse(res, response) {
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}
