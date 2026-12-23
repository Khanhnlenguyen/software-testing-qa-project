/** Lỗi HTTP có mã trạng thái rõ ràng; phần thân luôn theo dạng { message }. */
export class HttpError extends Error {
  constructor(status, message, headers = {}) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.headers = headers;
  }
}
