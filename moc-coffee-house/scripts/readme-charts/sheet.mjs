import fs from 'node:fs';
import opentype from 'opentype.js';

const load = (name) => {
  const data = fs.readFileSync(new URL(`${name}.ttf`, import.meta.url));
  return opentype.parse(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
};
const FONTS = { regular: load('regular'), semibold: load('semibold'), display: load('display') };

/** Hai bộ màu cùng tên; bộ tối được chọn riêng cho nền tối chứ không phải đảo tự động. */
const THEMES = {
  light: {
    page: '#fbf7ef',
    edge: '#dad6ce',
    panel: '#f2eee6',
    ink: '#2f2620',
    quiet: '#605852',
    line: '#d3cdc3',
    axis: '#8b8379',
    accent: '#a8432a',
    unit: '#17845a',
    e2e: '#2f6fb0',
    api: '#c07a12',
    library: '#a8432a',
    good: '#17845a',
    bad: '#a8432a',
    glass: '#8fa9ad',
    ice: '#ffffff',
    heat0: '#efeae0',
    heat1: '#d3e8dc',
    heat2: '#a4d0b9',
    heat3: '#67ad8b',
    heat4: '#17845a',
    heat5: '#0b5237',
    onheat: '#2f2620',
    onheat2: '#ffffff',
  },
  dark: {
    page: '#211b16',
    edge: '#433d36',
    panel: '#2e2822',
    ink: '#f7eee1',
    quiet: '#c4bbb0',
    line: '#4a433b',
    axis: '#8f867b',
    accent: '#ef9a72',
    unit: '#33a572',
    e2e: '#5590d0',
    api: '#cc8f2e',
    library: '#d9704c',
    good: '#33a572',
    bad: '#d9704c',
    glass: '#9db8bc',
    ice: '#f3efe6',
    heat0: '#2a2520',
    heat1: '#1c3b2d',
    heat2: '#1f5540',
    heat3: '#267355',
    heat4: '#45a87d',
    heat5: '#93dcb9',
    onheat: '#f7eee1',
    onheat2: '#14100d',
  },
};
const escape = (text) =>
  text.replace(
    /[&<>"]/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char],
  );
const round = (value) => Number(value.toFixed(2));

/**
 * Một hình SVG. Chữ được vẽ bằng đường nét nên hiện giống nhau trên mọi máy, kể cả khi GitHub
 * không cho ảnh tải phông. Màu viết dưới dạng tên, ví dụ `{ink}`, và thay khi xuất từng giao diện.
 */
export class Sheet {
  constructor(width, height, title, description) {
    Object.assign(this, { width, height, title, description });
    this.parts = [];
    this.glyphs = new Map();
    this.defs = '';
  }

  measure(text, size, font = 'regular') {
    return (
      (FONTS[font].stringToGlyphs(text).reduce((sum, { advanceWidth }) => sum + advanceWidth, 0) *
        size) /
      FONTS[font].unitsPerEm
    );
  }

  text(content, x, y, { size = 14, color = 'ink', font = 'regular', anchor = 'start' } = {}) {
    const face = FONTS[font];
    const scale = size / face.unitsPerEm;
    const text = String(content).normalize('NFC');
    const width = this.measure(text, size, font);
    let at = x - (anchor === 'middle' ? width / 2 : anchor === 'end' ? width : 0);
    const uses = face.stringToGlyphs(text).map((glyph) => {
      if (glyph.index === 0) throw new Error(`Phông thiếu ký tự trong: ${text}`);
      const key = `${font}-${glyph.index}`;
      if (!this.glyphs.has(key))
        this.glyphs.set(key, {
          id: `g${this.glyphs.size.toString(36)}`,
          path: glyph.getPath(0, 0, face.unitsPerEm).toPathData(0),
        });
      const { id, path } = this.glyphs.get(key);
      const use = path ? `<use href="#${id}" x="${round(at / scale)}"/>` : '';
      at += glyph.advanceWidth * scale;
      return use;
    });
    this.parts.push(
      `<g fill="{${color}}" transform="translate(0 ${round(y)}) scale(${round(scale * 1e4) / 1e4})">${uses.join('')}</g>`,
    );
    return width;
  }

  /** Ngắt dòng theo từ cho vừa `width`; trả về tung độ của dòng kế tiếp. */
  paragraph(content, x, y, width, { size = 14, leading = 1.5, ...style } = {}) {
    let line = '';
    let at = y;
    for (const word of content.split(' ')) {
      const longer = line ? `${line} ${word}` : word;
      if (line && this.measure(longer, size, style.font) > width) {
        this.text(line, x, at, { size, ...style });
        at += size * leading;
        line = word;
      } else line = longer;
    }
    this.text(line, x, at, { size, ...style });
    return at + size * leading;
  }

  add(markup) {
    this.parts.push(markup);
  }
  rect(x, y, width, height, fill, { radius = 0, extra = '' } = {}) {
    this.add(
      `<rect x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}" rx="${radius}" fill="{${fill}}" ${extra}/>`,
    );
  }
  line(x1, y1, x2, y2, color = 'line', width = 1, extra = '') {
    this.add(
      `<path d="M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}" stroke="{${color}}" stroke-width="${width}" fill="none" ${extra}/>`,
    );
  }
  path(d, { fill = 'none', stroke = 'none', width = 1.5, extra = '' } = {}) {
    const paint = (name) =>
      name === 'none' || name.startsWith('url') || name.startsWith('#') ? name : `{${name}}`;
    this.add(
      `<path d="${d}" fill="${paint(fill)}" stroke="${paint(stroke)}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`,
    );
  }
  heading(title, note) {
    this.text(title, 32, 50, { size: 25, font: 'display' });
    if (note) this.text(note, 32, 75, { size: 14, color: 'quiet' });
  }

  render(theme) {
    const symbols = [...this.glyphs.values()]
      .filter(({ path }) => path)
      .map(({ id, path }) => `<path id="${id}" d="${path}"/>`)
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.width} ${this.height}" role="img"><title>${escape(this.title)}</title><desc>${escape(this.description)}</desc><defs>${symbols}${this.defs}</defs><rect x=".5" y=".5" width="${this.width - 1}" height="${this.height - 1}" rx="14" fill="{page}" stroke="{edge}"/>${this.parts.join('')}</svg>\n`;
    return svg.replace(/\{(\w+)\}/g, (_, name) => {
      if (!THEMES[theme][name]) throw new Error(`Không có màu ${name}`);
      return THEMES[theme][name];
    });
  }
}
