/**
 * Kho đơn trong bộ nhớ, dùng khi chạy cục bộ và khi kiểm thử.
 * Có giới hạn để tiến trình không phình bộ nhớ: khi đầy, đơn cũ nhất bị bỏ trước.
 */
export function createMemoryStore({ maxOrders = 1000 } = {}) {
  const records = new Map();
  return {
    get size() {
      return records.size;
    },
    async get(id) {
      return records.get(id) ?? null;
    },
    /** Trả về false nếu mã đã tồn tại, không ghi đè. */
    async create(id, record) {
      if (records.has(id)) return false;
      if (records.size >= maxOrders) records.delete(records.keys().next().value);
      records.set(id, { ...record, cancelledAt: null });
      return true;
    },
    async cancel(id, cancelledAt) {
      const record = records.get(id);
      if (record && !record.cancelledAt) records.set(id, { ...record, cancelledAt });
    },
  };
}
