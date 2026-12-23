/** Lỗi do dữ liệu người dùng vi phạm quy tắc nghiệp vụ. API ánh xạ lỗi này sang HTTP 422. */
export class BusinessRuleError extends Error {
  constructor(message, errors) {
    super(message);
    this.name = 'BusinessRuleError';
    if (errors) this.errors = errors;
  }
}
