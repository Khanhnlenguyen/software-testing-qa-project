import { BusinessRuleError } from '../domain/errors.mjs';
import { PROMOTIONS } from '../domain/promotions.mjs';
import { readJsonObject } from '../http/body.mjs';
import { HttpError } from '../http/errors.mjs';
import { json } from '../http/respond.mjs';
import { ORDER_ID } from '../domain/order-id.mjs';
import { CancellationError, IdempotencyConflictError } from '../orders/order-service.mjs';

function toErrorResponse(error, logger) {
  if (error instanceof HttpError)
    return json(error.status, { message: error.message }, error.headers);
  if (error instanceof IdempotencyConflictError || error instanceof CancellationError)
    return json(409, { message: error.message });
  if (error instanceof BusinessRuleError)
    return json(422, {
      message: error.message,
      ...(error.errors && { errors: error.errors }),
    });
  logger.error('[Mộc API] Lỗi không mong đợi', error);
  return json(500, { message: 'Máy chủ gặp lỗi không mong đợi.' });
}

const missingOrder = () => new HttpError(404, 'Không tìm thấy đơn hàng.');

/**
 * API theo chuẩn web: nhận Request, trả Response. Máy chủ Node.js và Netlify Functions
 * cùng gọi hàm này nên hai môi trường không thể có hành vi khác nhau.
 * Trả về null nếu đường dẫn không thuộc API.
 */
export function createApi({ products, orders, health = () => ({}), extraRoutes = {}, logger }) {
  const routes = {
    '/api/products': { GET: () => json(200, { products }) },
    '/api/promotions': {
      GET: () =>
        json(200, {
          promotions: PROMOTIONS.map(({ code, title, summary }) => ({ code, title, summary })),
        }),
    },
    '/api/orders': {
      POST: async ({ request }) => {
        const body = await readJsonObject(request);
        const key = request.headers.get('idempotency-key') ?? '';
        if (key.length < 8 || key.length > 100)
          throw new HttpError(400, 'Thiếu khóa giao dịch hợp lệ.');
        const { created, order } = await orders.place(key, body);
        if (created) logger.info('[Mộc API] Đơn mô phỏng', order.id, order.total);
        return json(created ? 201 : 200, order);
      },
    },
    '/api/health': { GET: () => json(200, { ok: true, ...health() }) },
    ...extraRoutes,
  };
  const orderRoutes = {
    '': {
      GET: async ({ id }) => {
        const order = await orders.find(id);
        if (!order) throw missingOrder();
        return json(200, order);
      },
    },
    '/cancel': {
      POST: async ({ id }) => {
        const order = await orders.cancel(id);
        if (!order) throw missingOrder();
        return json(200, order);
      },
    },
  };

  function match(pathname) {
    if (Object.hasOwn(routes, pathname)) return { methods: routes[pathname] };
    const [, id, action = ''] = /^\/api\/orders\/([^/]+)(\/cancel)?$/.exec(pathname) ?? [];
    if (!id) return null;
    return { id, methods: orderRoutes[action] };
  }

  return async function handle(request) {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith('/api/')) return null;
    try {
      const route = match(pathname);
      if (!route) throw new HttpError(404, 'Không tìm thấy.');
      if (!Object.hasOwn(route.methods, request.method))
        throw new HttpError(405, 'Phương thức không được hỗ trợ.', {
          Allow: Object.keys(route.methods).join(', '),
        });
      if (route.id && !ORDER_ID.test(route.id)) throw missingOrder();
      return await route.methods[request.method]({ request, id: route.id });
    } catch (error) {
      return toErrorResponse(error, logger);
    }
  };
}
