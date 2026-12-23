/** Cài service worker và báo cho người dùng biết khi mất mạng. */
const banner = document.querySelector('#offline-banner');

function showConnection() {
  if (banner) banner.hidden = navigator.onLine;
}
window.addEventListener('online', showConnection);
window.addEventListener('offline', showConnection);
showConnection();

if ('serviceWorker' in navigator)
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('[Mộc] Chưa bật được chế độ ngoại tuyến', error.message);
    });
  });
