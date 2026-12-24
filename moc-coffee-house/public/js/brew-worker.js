/** Chạy bộ vẽ ly nước ngoài luồng chính, để trang luôn phản hồi dù máy vẽ chậm. */
import { createGlass } from './brew-glass.js';

const LORA = new FontFace('Lora', "url('/assets/lora-regular.woff2')", { weight: '400 700' });
let glass = null;

async function open({ canvas, ...options }) {
  try {
    self.fonts.add(LORA);
    await LORA.load();
    glass = await createGlass(canvas, {
      ...options,
      onState: (state, shown) => postMessage({ type: 'state', state, shown }),
    });
    postMessage({ type: 'ready' });
  } catch (error) {
    postMessage({ type: 'failed', message: error.message });
  }
}

self.onmessage = ({ data: { name, value } }) =>
  name === 'open' ? open(value) : glass[name](value);
