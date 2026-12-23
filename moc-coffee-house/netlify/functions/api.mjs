import { getStore } from '@netlify/blobs';
import { createCloudApi } from '../../src/cloud/cloud-api.mjs';

/** Nhất quán mạnh: khách vừa đặt xong phải tra được đơn ngay, dù rơi vào máy chủ khác. */
export default (request) =>
  createCloudApi({ blobs: getStore({ name: 'orders', consistency: 'strong' }) })(request);

export const config = {
  path: '/api/*',
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
