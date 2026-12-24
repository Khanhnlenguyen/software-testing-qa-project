/** Phân vị theo cách lấy thứ hạng gần nhất: P95 của 100 mẫu là mẫu nhỏ thứ 95. */
export function quantile(samples, share) {
  if (!samples.length) throw new RangeError('Cần ít nhất một mẫu đo.');
  if (!(share > 0 && share <= 1)) throw new RangeError('Phân vị phải lớn hơn 0 và không quá 1.');
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * share) - 1];
}
