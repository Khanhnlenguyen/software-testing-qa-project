/** localStorage có thể bị chặn, đầy hoặc chứa dữ liệu hỏng; không trường hợp nào được làm sập trang. */
export function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

/** Trả về false nếu trình duyệt không lưu được. */
export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
