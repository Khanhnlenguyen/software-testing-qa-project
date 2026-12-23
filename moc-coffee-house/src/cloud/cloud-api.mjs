import { createApi } from '../api/create-api.mjs';
import { products } from '../domain/catalog.mjs';
import { json } from '../http/respond.mjs';
import { createBlobStore } from '../orders/blob-store.mjs';
import { createOrderService } from '../orders/order-service.mjs';

/**
 * API chạy trên đám mây. Dùng chung mọi tuyến đơn hàng với máy chủ cục bộ, nhưng không mở
 * các tuyến đo tải: để công khai, chúng là công cụ ép máy chủ làm việc nặng.
 */
export function createCloudApi({ blobs, now, logger = console }) {
  const handle = createApi({
    products,
    orders: createOrderService({ products, store: createBlobStore(blobs), now }),
    logger,
    health: () => ({ runtime: 'netlify' }),
  });
  return async (request) => (await handle(request)) ?? json(404, { message: 'Không tìm thấy.' });
}
