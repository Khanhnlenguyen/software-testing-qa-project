import { money } from './dom.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');
export const motionAllowed = () => !still.matches;

/** Đổi nội dung kèm chuyển cảnh nếu trình duyệt hỗ trợ; nếu không thì đổi ngay. */
export function withTransition(update) {
  if (!document.startViewTransition || !motionAllowed() || document.hidden) return void update();
  const transition = document.startViewTransition(update);
  // Chuyển cảnh bị bỏ qua (người xem bấm nhanh) không phải là lỗi.
  for (const step of [transition.ready, transition.finished]) step.catch(() => {});
}

/** Ảnh thức uống bay theo đường cong từ nơi vừa bấm vào giỏ hàng. */
export function flyToCart(source, image) {
  const target = document.querySelector('#cart-icon');
  if (!motionAllowed() || !source || !target.getClientRects().length) return;
  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const size = 76;
  const start = [from.left + from.width / 2 - size / 2, from.top + from.height / 2 - size / 2];
  const end = [to.left + to.width / 2 - size / 2, to.top + to.height / 2 - size / 2];
  const [dx, dy] = [end[0] - start[0], end[1] - start[1]];
  const lift = Math.min(-90, dy * 0.25 - 90);
  const node = document.createElement('img');
  Object.assign(node, { src: image, alt: '', className: 'flying-drink' });
  node.style.left = `${start[0]}px`;
  node.style.top = `${start[1]}px`;
  document.body.append(node);
  const frames = Array.from({ length: 13 }, (_, index) => {
    const t = index / 12;
    const y = 2 * (1 - t) * t * (dy / 2 + lift) + t * t * dy;
    const scale = 1 - 0.78 * t ** 1.6;
    return {
      transform: `translate(${dx * t}px, ${y}px) scale(${scale}) rotate(${-14 * Math.sin(t * Math.PI)}deg)`,
      opacity: t > 0.9 ? 0.4 : 1,
    };
  });
  node.animate(frames, { duration: 720, easing: 'cubic-bezier(.4,.1,.5,1)' }).onfinish = () => {
    node.remove();
    document
      .querySelector('#open-cart')
      .animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.09)' }, { transform: 'scale(1)' }],
        {
          duration: 260,
          easing: 'ease-out',
        },
      );
  };
}

const running = new WeakMap();

/** Số tiền chạy tới giá trị mới. Trình đọc màn hình luôn nhận ngay giá trị cuối. */
export function rollMoney(node, value) {
  const from = running.get(node)?.value ?? value;
  cancelAnimationFrame(running.get(node)?.frame);
  const finish = () => (node.textContent = `${money(value)} đ`);
  if (from === value || !motionAllowed()) {
    running.set(node, { value });
    return void finish();
  }
  const begin = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - begin) / 320);
    if (t === 1) return void finish();
    const shown = from + (value - from) * (1 - (1 - t) ** 3);
    node.textContent = `${money(Math.round(shown / 500) * 500)} đ`;
    running.set(node, { value, frame: requestAnimationFrame(step) });
  };
  running.set(node, { value, frame: requestAnimationFrame(step) });
}
