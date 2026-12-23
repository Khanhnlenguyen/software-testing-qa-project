/**
 * Vẽ một con bọ bằng SVG từ một chuỗi định danh. Cùng định danh luôn cho cùng một hình,
 * nên mỗi lỗi trong bộ sưu tập có diện mạo riêng mà không cần tệp ảnh nào.
 */
const SHELLS = ['#a4452a', '#2f6b57', '#7a4b86', '#b07a1e', '#2d5f8a', '#8a3550', '#5b6b2c'];
const INK = '#1d2621';

function seeded(text) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0;
  return (minimum, maximum) => {
    value = Math.imul(value ^ (value >>> 15), 2246822519) >>> 0;
    value = Math.imul(value ^ (value >>> 13), 3266489917) >>> 0;
    return minimum + (value / 4294967296) * (maximum - minimum);
  };
}

const mirror = (shape) => `${shape}<g transform="matrix(-1 0 0 1 100 0)">${shape}</g>`;
const round = (value) => Math.round(value * 10) / 10;

export function specimen(id) {
  const next = seeded(id);
  const shell = SHELLS[Math.floor(next(0, SHELLS.length))];
  const width = next(14, 21);
  const length = next(22, 30);
  const head = next(7, 10);
  const reach = next(26, 34);
  const center = 64;
  const top = center - length;

  const legs = [-0.5, 0.1, 0.65]
    .map((position, index) => {
      const y = center + position * length;
      const knee = y + (index - 1) * 7 - 5;
      return `<path d="M${round(50 + width * 0.8)} ${round(y)} L${round(50 + reach * 0.85)} ${round(knee)} L${round(50 + reach + 5)} ${round(y + (index - 0.7) * 13)}"/>`;
    })
    .join('');
  const antenna = `<path d="M53 ${round(top - head)} q${round(next(5, 13))} ${round(-next(4, 10))} ${round(next(13, 20))} ${round(-next(6, 14))}"/>`;

  let pattern = '';
  if (next(0, 1) < 0.55)
    for (let row = 0; row < 3; row++) {
      const y = center - length * 0.45 + row * length * 0.45;
      pattern += `<circle cx="${round(50 + width * next(0.35, 0.6))}" cy="${round(y)}" r="${round(next(1.8, 3.6))}"/>`;
    }
  else
    for (let row = 0; row < 3; row++) {
      const y = center - length * 0.4 + row * length * 0.42;
      pattern += `<path d="M50 ${round(y)} h${round(width * 0.8)} v3 h-${round(width * 0.8)}z"/>`;
    }

  return `<svg class="specimen" viewBox="0 0 100 100" aria-hidden="true">
    <g fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${mirror(legs + antenna)}</g>
    <ellipse cx="50" cy="${round(top - head * 0.35)}" rx="${round(head)}" ry="${round(head * 0.85)}" fill="${INK}"/>
    <ellipse cx="50" cy="${center}" rx="${round(width)}" ry="${round(length)}" fill="${shell}"/>
    <g fill="${INK}" opacity="0.78">${mirror(pattern)}</g>
    <path d="M${round(50 - width * 0.86)} ${round(center - length * 0.5)} Q50 ${round(center - length * 0.28)} ${round(50 + width * 0.86)} ${round(center - length * 0.5)}" fill="none" stroke="${INK}" stroke-width="1.8"/>
    <path d="M50 ${round(center - length * 0.38)} V${round(center + length)}" stroke="${INK}" stroke-width="1.6"/>
  </svg>`;
}
