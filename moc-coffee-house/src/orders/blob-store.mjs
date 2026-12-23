/**
 * Kho đơn trên Netlify Blobs. `blobs` là một store đã mở ở chế độ nhất quán mạnh.
 * Đơn và lệnh hủy nằm ở hai khóa riêng, mỗi khóa chỉ được tạo một lần. Nhờ vậy hai yêu cầu
 * đồng thời không thể ghi đè lên nhau dù Blobs không có giao dịch.
 */
export function createBlobStore(blobs) {
  const orderKey = (id) => `orders/${id}`;
  const cancelKey = (id) => `cancelled/${id}`;
  return {
    async get(id) {
      const [record, cancelled] = await Promise.all([
        blobs.get(orderKey(id), { type: 'json' }),
        blobs.get(cancelKey(id), { type: 'json' }),
      ]);
      return record && { ...record, cancelledAt: cancelled?.at ?? null };
    },
    async create(id, record) {
      const { modified } = await blobs.setJSON(orderKey(id), record, { onlyIfNew: true });
      return modified;
    },
    async cancel(id, cancelledAt) {
      await blobs.setJSON(cancelKey(id), { at: cancelledAt }, { onlyIfNew: true });
    },
    /** Xóa đơn tạo trước mốc `before`. Trả về số đơn đã xóa. */
    async purge(before) {
      const { blobs: entries } = await blobs.list({ prefix: 'orders/' });
      let removed = 0;
      for (const { key } of entries) {
        const record = await blobs.get(key, { type: 'json' });
        if (record && Date.parse(record.order.createdAt) >= before.getTime()) continue;
        await blobs.delete(key);
        await blobs.delete(cancelKey(key.slice('orders/'.length)));
        removed++;
      }
      return removed;
    },
  };
}
