/**
 * Service worker của Mộc.
 * - Trang, mã, dữ liệu và danh mục: ưu tiên mạng, mất mạng mới dùng bản đã lưu.
 * - Ảnh và phông chữ: trả bản đã lưu ngay rồi cập nhật ngầm.
 * - Đơn hàng và mọi yêu cầu ghi dữ liệu: không bao giờ lưu, luôn đi thẳng tới máy chủ.
 */
const CACHE = 'moc-v4';
const SHELL = [
  '/',
  '/css/fonts.css',
  '/css/store.css',
  '/css/tracking.css',
  '/css/home.css',
  '/js/theme.js',
  '/js/theme-toggle.js',
  '/js/shop.js',
  '/js/shop-state.js',
  '/js/shop-render.js',
  '/js/shop-dialogs.js',
  '/js/shop-checkout.js',
  '/js/shop-tracking.js',
  '/js/dom.js',
  '/js/storage.js',
  '/js/effects.js',
  '/js/steam.js',
  '/js/specimen.js',
  '/js/brew-bar.js',
  '/js/brew-drinks.js',
  '/js/brew-glass.js',
  '/js/brew-shader.js',
  '/js/brew-sound.js',
  '/js/brew-stage.js',
  '/js/brew-worker.js',
  '/js/pwa.js',
  '/domain/brew/physics.mjs',
  '/domain/brew/recipe.mjs',
  '/domain/daypart.mjs',
  '/domain/errors.mjs',
  '/domain/order-id.mjs',
  '/domain/order-status.mjs',
  '/domain/product-search.mjs',
  '/domain/promotions.mjs',
  '/domain/rules.mjs',
  '/domain/shop-logic.mjs',
  '/api/products',
  '/assets/icon.svg',
  '/assets/hero.webp',
  '/assets/hero-small.webp',
  '/assets/coffee-card.webp',
  '/assets/coldbrew-card.webp',
  '/assets/espresso-card.webp',
  '/assets/matcha-card.webp',
  '/assets/peach-card.webp',
  '/assets/lemon-card.webp',
  '/assets/be-vietnam-regular.woff2',
  '/assets/be-vietnam-medium.woff2',
  '/assets/be-vietnam-semibold.woff2',
  '/assets/lora-regular.woff2',
  '/assets/lora-italic.woff2',
];
const CACHEABLE_API = new Set(['/api/products', '/api/promotions']);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))),
      )
      .then(() => self.clients.claim()),
  );
});

async function store(request, response) {
  if (response.ok) await (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

async function networkFirst(request) {
  try {
    return await store(request, await fetch(request));
  } catch (error) {
    const cached = await caches.match(request, { ignoreSearch: request.mode === 'navigate' });
    if (cached) return cached;
    throw error;
  }
}

async function staleWhileRevalidate(event) {
  const cached = await caches.match(event.request);
  const fresh = fetch(event.request).then((response) => store(event.request, response));
  if (!cached) return fresh;
  event.waitUntil(fresh.catch(() => {}));
  return cached;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/') && !CACHEABLE_API.has(url.pathname)) return;
  event.respondWith(
    url.pathname.startsWith('/assets/') ? staleWhileRevalidate(event) : networkFirst(request),
  );
});
