import { quantile } from '/domain/stats.mjs';
import { vi } from './charts.js';
import { $ } from './dom.js';

const SAMPLES = 30;
const WIDTH = 1000;

/** Vạch mẫu đo trên một trục thời gian; hai vạch dài là P50 và P95. */
function draw(samples) {
  const maximum = Math.max(50, Math.ceil(Math.max(...samples) / 50) * 50);
  const at = (value) => (value / maximum) * WIDTH;
  const marks = samples.map(
    (value) => `<line class="sample" x1="${at(value)}" x2="${at(value)}" y1="34" y2="66"/>`,
  );
  const guides = [
    [0.5, 'P50'],
    [0.95, 'P95'],
  ].map(([share, label]) => {
    const value = quantile(samples, share);
    const right = at(value) > WIDTH * 0.86;
    return `<line class="guide" x1="${at(value)}" x2="${at(value)}" y1="${share === 0.5 ? 12 : 22}" y2="74"/><text x="${at(value) + (right ? -6 : 6)}" y="${share === 0.5 ? 12 : 26}" text-anchor="${right ? 'end' : 'start'}">${label} ${vi(value)} ms</text>`;
  });
  const ticks = [0, 0.5, 1].map(
    (share) =>
      `<text x="${share * WIDTH}" y="98" text-anchor="${['start', 'middle', 'end'][share * 2]}">${vi(maximum * share)} ms</text>`,
  );
  $('#pulse').innerHTML =
    `<svg viewBox="0 0 ${WIDTH} 104" aria-hidden="true"><line class="axis" x1="0" x2="${WIDTH}" y1="76" y2="76"/>${marks.join('')}${samples.length === SAMPLES ? guides.join('') : ''}${ticks.join('')}</svg>`;
}

async function measure() {
  const button = $('#pulse-run');
  button.disabled = true;
  const samples = [];
  try {
    // Yêu cầu đầu tiên còn phải mở kết nối nên chỉ dùng để khởi động, không tính vào mẫu.
    const { runtime } = await (await fetch('/api/health', { cache: 'no-store' })).json();
    for (let index = 0; index < SAMPLES; index++) {
      const begin = performance.now();
      const response = await fetch('/api/health', { cache: 'no-store' });
      await response.arrayBuffer();
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      samples.push(performance.now() - begin);
      draw(samples);
      $('#pulse-note').textContent = `Đã gửi ${index + 1} trên ${SAMPLES} yêu cầu.`;
    }
    const place = runtime === 'node' ? 'máy chủ Node cục bộ' : 'hàm đám mây Netlify';
    $('#pulse-note').textContent =
      `Từ máy bạn tới ${place}: một nửa số yêu cầu xong trong ${vi(quantile(samples, 0.5))} ms, 95% xong trong ${vi(quantile(samples, 0.95))} ms. Con số gồm cả thời gian đường truyền.`;
  } catch (error) {
    $('#pulse-note').textContent = `Chưa đo xong vì mất kết nối với máy chủ (${error.message}).`;
  }
  button.disabled = false;
}

export const setupPulse = () => $('#pulse-run').addEventListener('click', measure);
