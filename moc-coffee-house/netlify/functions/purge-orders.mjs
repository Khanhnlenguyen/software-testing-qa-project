import { getStore } from '@netlify/blobs';
import { createBlobStore } from '../../src/orders/blob-store.mjs';

const KEEP_HOURS = 24;

/** Mỗi giờ xóa các đơn mô phỏng đã quá 24 giờ. */
export default async () => {
  const store = createBlobStore(getStore({ name: 'orders', consistency: 'strong' }));
  const removed = await store.purge(new Date(Date.now() - KEEP_HOURS * 3_600_000));
  console.info(`[Mộc] Đã xóa ${removed} đơn quá hạn`);
};

export const config = { schedule: '@hourly' };
