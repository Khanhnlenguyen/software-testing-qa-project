/**
 * Vẽ các biểu đồ trong README từ public/data/quality.json, mỗi hình một bản sáng và một bản tối.
 *   node scripts/generate-readme-charts.mjs           ghi docs/images/charts/*.svg
 *   node scripts/generate-readme-charts.mjs --check   báo lỗi nếu hình trong kho đã cũ so với số liệu
 */
import fs from 'node:fs';
import config from '../playwright.config.js';
import { DRINKS } from '../public/js/brew-drinks.js';
import { createIce, settleIce } from '../src/domain/brew/physics.mjs';
import { brew, CUBE_EDGE } from '../src/domain/brew/recipe.mjs';
import { BusinessRuleError } from '../src/domain/errors.mjs';
import { arrivalOdds, deliver, drawLuck } from '../src/domain/network/simulator.mjs';
import { orderProgress } from '../src/domain/order-status.mjs';
import { evaluatePromotion } from '../src/domain/promotions.mjs';
import {
  calculateCartTotals,
  normalizeCartItem,
  validateCustomer,
} from '../src/domain/shop-logic.mjs';
import { Sheet } from './readme-charts/sheet.mjs';

const data = JSON.parse(
  fs.readFileSync(new URL('../public/data/quality.json', import.meta.url), 'utf8'),
);
const number = (value, digits = 0) =>
  value.toLocaleString('vi-VN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const LEVELS = [
  ['Unit', 'unit'],
  ['API', 'api'],
  ['E2E', 'e2e'],
];
const at = (level) => data.cases.filter((entry) => entry.level === level).length;
const total = data.cases.length;
const WIDTH = 920;

function pyramid() {
  const libraryCases = data.library.functions.reduce((sum, { cases }) => sum + cases.length, 0);
  const layers = [
    [
      'E2E',
      'e2e',
      'trình duyệt thật',
      `${data.endToEnd.runs} lượt chạy trên ${data.endToEnd.projects.length} cấu hình`,
    ],
    ['API', 'api', 'yêu cầu HTTP thật', 'Hợp đồng OpenAPI, bảo mật, mô hình trạng thái'],
    ['Unit', 'unit', 'hàm thuần', 'Giá trị biên, tính chất, vật lý, xác suất'],
  ];
  const sheet = new Sheet(
    WIDTH,
    430,
    'Tháp kiểm thử',
    `${total} ca kiểm thử web: ${LEVELS.map(([level]) => `${at(level)} ca ${level}`).join(', ')}; ${libraryCases} ca cho thư viện C#.`,
  );
  sheet.heading(
    'Tháp kiểm thử',
    `${number(total)} ca cho website, bề ngang mỗi tầng tỉ lệ với số ca`,
  );
  const largest = Math.max(...LEVELS.map(([level]) => at(level)));
  layers.forEach(([level, color, name, note], index) => {
    const width = (at(level) / largest) * 330;
    const y = 104 + index * 76;
    sheet.rect(212 - width / 2, y, width, 66, color, { radius: 5 });
    sheet.text(number(at(level)), 212, y + 44, {
      size: 32,
      font: 'display',
      anchor: 'middle',
      color: 'page',
    });
    sheet.text(`${level}, ${name}`, 402, y + 29, { size: 16, font: 'semibold' });
    sheet.text(note, 402, y + 51, { color: 'quiet' });
  });
  sheet.line(32, 344, WIDTH - 32, 344);
  const facts = [
    [`${number(data.coverage.total.lines, 1)}%`, 'dòng lệnh được phủ'],
    [`${number(data.mutation.score, 1)}%`, 'đột biến bị phát hiện'],
    [`${libraryCases}`, 'bộ dữ liệu C#, hai thư viện'],
    ['0', 'ca trượt'],
  ];
  facts.forEach(([value, label], index) => {
    const x = 32 + index * 216;
    sheet.text(value, x, 385, { size: 28, font: 'display' });
    sheet.text(label, x, 408, { size: 14, color: 'quiet' });
  });
  return sheet;
}

function releases() {
  const sheet = new Sheet(
    WIDTH,
    350,
    'Số ca kiểm thử web qua từng phiên bản',
    data.releases.map(({ version, webCases }) => `Phiên bản ${version}: ${webCases} ca`).join('. '),
  );
  sheet.heading(
    'Bộ kiểm thử lớn lên cùng dự án',
    'Số ca cho website và số lỗi tìm được khi làm từng phiên bản',
  );
  const largest = Math.max(...data.releases.map(({ webCases }) => webCases));
  const step = (WIDTH - 64) / data.releases.length;
  sheet.line(32, 286, WIDTH - 32, 286, 'axis');
  data.releases.forEach(({ version, webCases }, index) => {
    const x = 32 + index * step + 14;
    const height = (webCases / largest) * 158;
    const bugs = data.defects.filter(({ fixed }) => fixed === version).length;
    sheet.path(`M${x} 286v${-(height - 4)}q0-4 4-4h${68}q4 0 4 4v${height - 4}z`, { fill: 'unit' });
    sheet.text(number(webCases), x + 38, 286 - height - 10, {
      size: 22,
      font: 'display',
      anchor: 'middle',
    });
    sheet.text(`Phiên bản ${version}`, x, 310, { size: 15, font: 'semibold' });
    sheet.text(bugs ? `${bugs} lỗi được sửa` : 'Chưa sửa lỗi nào', x, 331, { color: 'quiet' });
  });
  return sheet;
}

const SHORT = {
  RQ01: 'Danh mục, tìm kiếm, sắp xếp',
  RQ02: 'Giá, tùy chọn và giới hạn 10 ly',
  RQ03: 'Mã ưu đãi và phí giao hàng',
  RQ04: 'Xác thực dữ liệu đầu vào',
  RQ05: 'Tạo đơn, chống tạo trùng',
  RQ06: 'Lịch sử đơn, khôi phục giỏ',
  RQ07: 'Thực nghiệm tải',
  RQ08: 'Máy chủ không sập',
  RQ09: 'Khớp đặc tả OpenAPI',
  RQ10: 'Bảo mật cơ bản',
  RQ11: 'Khả năng tiếp cận',
  RQ12: 'Khổ màn hình, tốc độ',
  RQ13: 'Theo dõi và hủy đơn',
  RQ14: 'Cài đặt, dùng ngoại tuyến',
  RQ15: 'Trò chơi Săn lỗi',
  RQ16: 'Trang Chất lượng',
  RQ17: 'Bản đám mây',
  RQ18: 'Quầy pha 3D',
  RQ19: 'Phòng đột biến',
  RQ20: 'Phòng mất mạng',
  RQ21: 'Giao diện sáng tối, chuyển động',
};
const heat = (count) =>
  [
    [0, 'heat0'],
    [2, 'heat1'],
    [6, 'heat2'],
    [12, 'heat3'],
    [24, 'heat4'],
    [Infinity, 'heat5'],
  ].find(([limit]) => count <= limit)[1];

function trace() {
  const ids = Object.keys(data.requirements);
  const half = Math.ceil(ids.length / 2);
  const height = 150 + half * 31;
  const sheet = new Sheet(
    WIDTH,
    height,
    'Truy vết yêu cầu tới ca kiểm thử',
    ids
      .map((id) => `${id}: ${data.cases.filter(({ requirement }) => requirement === id).length} ca`)
      .join(', '),
  );
  sheet.heading(
    'Yêu cầu nào được kiểm thử ở tầng nào',
    `${ids.length} yêu cầu, ô càng đậm càng nhiều ca`,
  );
  for (const column of [0, 1]) {
    const x = 32 + column * 440;
    LEVELS.forEach(([level], index) =>
      sheet.text(level, x + 294 + index * 44, 112, { size: 13, color: 'quiet', anchor: 'middle' }),
    );
    ids.slice(column * half, (column + 1) * half).forEach((id, row) => {
      const y = 122 + row * 31;
      if (!SHORT[id]) throw new Error(`Thiếu tên ngắn cho ${id}`);
      sheet.text(id, x, y + 19, { size: 13, color: 'quiet' });
      sheet.text(SHORT[id], x + 44, y + 19, { size: 14 });
      LEVELS.forEach(([level], index) => {
        const count = data.cases.filter(
          (entry) => entry.requirement === id && entry.level === level,
        ).length;
        const color = heat(count);
        sheet.rect(x + 274 + index * 44, y, 40, 27, color, { radius: 4 });
        if (count)
          sheet.text(count, x + 294 + index * 44, y + 19, {
            size: 13,
            font: 'semibold',
            anchor: 'middle',
            color: ['heat4', 'heat5'].includes(color) ? 'onheat2' : 'onheat',
          });
      });
    });
  }
  return sheet;
}

function mutation() {
  const files = data.mutation.files
    .map((file) => ({ ...file, all: file.killed + file.survived }))
    .sort((a, b) => b.all - a.all);
  const sheet = new Sheet(
    WIDTH,
    150 + files.length * 25,
    'Kiểm thử đột biến theo tệp',
    files.map(({ file, killed, all }) => `${file}: ${killed} trên ${all}`).join(', '),
  );
  sheet.heading(
    `${number(data.mutation.killed)} trên ${number(data.mutation.total)} đột biến bị phát hiện`,
    'Mỗi đột biến là một lỗi nhỏ cấy vào mã nguồn; đột biến sống sót là lỗi mà bộ kiểm thử không thấy',
  );
  const scale = 470 / files[0].all;
  sheet.rect(32, 96, 12, 12, 'good', { radius: 2 });
  sheet.text('Bị phát hiện', 50, 107, { size: 13, color: 'quiet' });
  sheet.rect(148, 96, 12, 12, 'bad', { radius: 2 });
  sheet.text('Sống sót, đều tương đương với mã gốc', 166, 107, { size: 13, color: 'quiet' });
  files.forEach(({ file, killed, survived }, row) => {
    const y = 124 + row * 25;
    sheet.text(file, 32, y + 14, { size: 14 });
    const width = killed * scale;
    sheet.rect(280, y + 1, width, 17, 'good', { radius: 3 });
    if (survived)
      sheet.rect(282 + width, y + 1, Math.max(5, survived * scale), 17, 'bad', { radius: 2 });
    sheet.text(
      survived ? `${killed}, sót ${survived}` : `${killed}`,
      290 + width + (survived ? Math.max(5, survived * scale) : 0),
      y + 15,
      { size: 13, color: 'quiet' },
    );
  });
  return sheet;
}

const attempt = (action) => {
  try {
    return action();
  } catch (error) {
    if (error instanceof BusinessRuleError) return null;
    throw error;
  }
};
/** Giá thử nghiệm để tiền hàng rơi đúng vào con số cần xét. */
const priced = (price) => [{ id: 'mau', name: 'Mẫu', price, category: 'tea' }];
const oneCup = { id: 'mau', size: 'M', sugar: '50', ice: '50', note: '', qty: 1 };
const clock = (time) => new Date(`2026-12-24T${time}:00+07:00`);
const promo = (code, subtotal, time = '12:00') =>
  evaluatePromotion(code, {
    lines: [{ category: 'tea', lineTotal: subtotal }],
    subtotal,
    method: 'delivery',
    now: clock(time),
  });

/** Mỗi điểm được chạy qua chính hàm của cửa hàng; hình chỉ vẽ lại câu trả lời. */
const BOUNDARIES = [
  {
    title: 'Số ly mỗi tùy chọn',
    zones: ['Từ chối', 'Nhận', 'Từ chối'],
    points: [0, 1, 10, 11],
    accepts: (qty) => attempt(() => normalizeCartItem({ ...oneCup, qty }, priced(1000))) !== null,
  },
  {
    title: 'CHIEU20 theo giờ Việt Nam',
    zones: ['Chưa mở', 'Giảm 20%', 'Đã đóng'],
    points: ['13:59', '14:00', '16:59', '17:00'],
    accepts: (time) => promo('CHIEU20', 50_000, time).reason === '',
  },
  {
    title: 'Độ dài họ tên',
    zones: ['Quá ngắn', 'Nhận', 'Quá dài'],
    points: [1, 2, 80, 81],
    accepts: (length) =>
      validateCustomer({
        name: 'K'.repeat(length),
        phone: '0900000000',
        address: 'Địa chỉ tổng hợp 01',
      }).valid,
  },
  {
    title: 'Miễn phí giao hàng',
    zones: ['Phí 15.000 đồng', 'Miễn phí'],
    points: [199_999, 200_000],
    accepts: (price) =>
      calculateCartTotals([oneCup], priced(price), '', { method: 'delivery' }).shipping === 0,
  },
  {
    title: 'FREESHIP',
    zones: ['Không đủ điều kiện', 'Áp dụng'],
    points: [79_999, 80_000],
    accepts: (subtotal) => promo('FREESHIP', subtotal).reason === '',
  },
  {
    title: 'Trần giảm của MOC10',
    zones: ['Giảm đúng 10%', 'Giữ ở 30.000 đồng'],
    points: [299_990, 300_010],
    accepts: (subtotal) => promo('MOC10', subtotal).discount === Math.round(subtotal * 0.1),
  },
  {
    title: 'Hủy đơn, tính bằng giây',
    zones: ['Còn hủy được', 'Quầy đã pha'],
    points: [29_999, 30_000],
    label: (ms) => number(ms / 1000, 3),
    accepts: (ms) =>
      orderProgress(
        { createdAt: clock('12:00').toISOString(), fulfilment: { method: 'delivery' } },
        new Date(clock('12:00').getTime() + ms),
      ).cancellable,
  },
];

function boundaries() {
  const [left, right] = [262, WIDTH - 32];
  const sheet = new Sheet(
    WIDTH,
    112 + BOUNDARIES.length * 66,
    'Giá trị biên của từng quy tắc',
    BOUNDARIES.map(
      ({ title, points, accepts }) =>
        `${title}: ${points.map((point) => `${point} ${accepts(point) ? 'nhận' : 'không'}`).join(', ')}`,
    ).join('. '),
  );
  sheet.heading(
    'Lỗi hay nấp ở ranh giới',
    'Mỗi chấm là một giá trị thử, kết quả do chính mã của cửa hàng trả về',
  );
  BOUNDARIES.forEach(({ title, zones, points, accepts, label }, row) => {
    const y = 104 + row * 66;
    if (new Set(points.map((point) => accepts(point))).size < 2)
      throw new Error(`${title}: hai phía ranh giới cho cùng một kết quả.`);
    sheet.text(title, 32, y + 19, { size: 15, font: 'semibold' });
    const width = (right - left) / zones.length;
    zones.forEach((zone, index) => {
      const good = accepts(points[Math.min(index * 2, points.length - 1)] ?? points.at(-1));
      sheet.rect(
        left + index * width + (index ? 1 : 0),
        y,
        width - (index ? 1 : 0),
        28,
        good ? 'heat2' : 'panel',
        {
          extra: good ? '' : 'stroke="{line}"',
        },
      );
      sheet.text(zone, left + (index + 0.5) * width, y + 19, { size: 13, anchor: 'middle' });
    });
    points.forEach((point, index) => {
      const edge = left + (Math.floor(index / 2) + 1) * width;
      const x = edge + (index % 2 ? 36 : -36);
      const good = accepts(point);
      sheet.add(
        `<circle cx="${number3(x)}" cy="${y + 14}" r="6" fill="{${good ? 'good' : 'page'}}" stroke="{${good ? 'page' : 'bad'}}" stroke-width="2.5"/>`,
      );
      const text = label ? label(point) : typeof point === 'number' ? number(point) : point;
      sheet.text(text, x, y + 47, { size: 12.5, color: 'quiet', anchor: 'middle' });
    });
  });
  return sheet;
}

function load() {
  const { levels, binMs, cpu, measuredAt } = data.load;
  const sheet = new Sheet(
    WIDTH,
    400,
    'Phân bố thời gian phản hồi khi tải tăng',
    levels
      .map(({ users, p50Ms, p95Ms }) => `${users} luồng: P50 ${p50Ms} ms, P95 ${p95Ms} ms`)
      .join('. '),
  );
  const date = new Date(measuredAt).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  sheet.heading(
    'Thời gian phản hồi khi tải tăng',
    `900 yêu cầu mỗi mức, đo ngày ${date} trên ${cpu.replace(/\(R\)|\(TM\)|12th Gen /g, '').trim()}`,
  );
  const longest = Math.max(...levels.map(({ maxMs }) => maxMs));
  const limit = Math.ceil(longest / 20) * 20;
  const x = (ms) => 150 + (ms / limit) * 560;
  for (let tick = 0; tick <= limit; tick += 20) {
    sheet.line(x(tick), 104, x(tick), 356, 'line');
    sheet.text(tick === limit ? `${tick} ms` : tick, x(tick), 378, {
      size: 13,
      color: 'quiet',
      anchor: 'middle',
    });
  }
  levels.forEach(({ users, bins, p50Ms, p95Ms, perSecond }, row) => {
    const base = 184 + row * 84;
    const peak = Math.max(...bins);
    const points = [
      [0, 0],
      ...bins.map((count, index) => [(index + 0.5) * binMs, count / peak]),
      [bins.length * binMs, 0],
    ];
    const place = points.map(([ms, share]) => [x(Math.min(ms, limit)), base - share * 62]);
    const curve = place
      .slice(1)
      .map(([px, py], index) => {
        const middle = (place[index][0] + px) / 2;
        return `C${number3(middle)} ${number3(place[index][1])} ${number3(middle)} ${number3(py)} ${number3(px)} ${number3(py)}`;
      })
      .join('');
    sheet.path(`M${place[0].join(' ')}${curve}Z`, {
      fill: 'unit',
      stroke: 'unit',
      extra: 'fill-opacity=".28"',
    });
    sheet.line(150, base, 710, base, 'axis');
    for (const [ms, height] of [
      [p50Ms, 66],
      [p95Ms, 34],
    ])
      sheet.line(
        x(ms),
        base,
        x(ms),
        base - height,
        'ink',
        1.5,
        ms === p95Ms ? 'stroke-dasharray="4 3"' : '',
      );
    sheet.text(`${users} luồng`, 32, base - 14, { size: 16, font: 'semibold' });
    sheet.text(`P50 ${number(p50Ms, 1)} ms`, 736, base - 40, { size: 14 });
    sheet.text(`P95 ${number(p95Ms, 1)} ms`, 736, base - 20, { size: 14 });
    sheet.text(`${number(perSecond)} yêu cầu/giây`, 736, base, { size: 14, color: 'quiet' });
  });
  return sheet;
}
const number3 = (value) => Number(value.toFixed(1));

function lighthouse() {
  const { pages, target, runs, version, measuredAt } = data.lighthouse;
  const names = [...new Set(pages.map(({ title }) => title))];
  const METRICS = [
    ['performance', 'Hiệu năng'],
    ['accessibility', 'Tiếp cận'],
    ['bestPractices', 'Thực hành tốt'],
    ['seo', 'SEO'],
  ];
  const sheet = new Sheet(
    WIDTH,
    148 + names.length * 66,
    'Điểm Lighthouse',
    pages
      .map((page) => `${page.title} ${page.device}: ${METRICS.map(([key]) => page[key]).join('/')}`)
      .join('. '),
  );
  const date = new Date(measuredAt).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  sheet.heading(
    'Điểm Lighthouse của từng trang',
    `Trung vị ${runs} lần đo ngày ${date} trên ${target}, Lighthouse ${version}`,
  );
  const columns = [
    ['mobile', 'Điện thoại', 224],
    ['desktop', 'Máy tính', 574],
  ];
  for (const [, label, left] of columns) {
    sheet.text(label, left, 112, { size: 15, font: 'semibold' });
    METRICS.forEach(([, metric], index) =>
      sheet.text(metric, left + 30 + index * 82, 132, {
        size: 12,
        color: 'quiet',
        anchor: 'middle',
      }),
    );
  }
  names.forEach((name, row) => {
    const y = 172 + row * 66;
    sheet.text(name, 32, y + 6, { size: 16 });
    for (const [device, , left] of columns) {
      const page = pages.find((entry) => entry.title === name && entry.device === device);
      METRICS.forEach(([key], index) => {
        const score = page[key];
        const [cx, radius] = [left + 30 + index * 82, 22];
        const length = 2 * Math.PI * radius;
        sheet.add(
          `<circle cx="${cx}" cy="${y}" r="${radius}" fill="none" stroke="{line}" stroke-width="4"/>`,
        );
        sheet.add(
          `<circle cx="${cx}" cy="${y}" r="${radius}" fill="none" stroke="{${score >= 90 ? 'good' : score >= 50 ? 'api' : 'bad'}}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${number3((length * score) / 100)} ${number3(length)}" transform="rotate(-90 ${cx} ${y})"/>`,
        );
        sheet.text(score, cx, y + 5, { size: 15, font: 'semibold', anchor: 'middle' });
      });
    }
  });
  return sheet;
}

/** Trộn hai màu hex, dùng cho lớp nước chuyển từ cà phê sang sữa. */
const hex = (rgb) =>
  `#${rgb
    .map((value) =>
      Math.round(value * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

function anatomy() {
  const order = { id: 'coffee', size: 'M', sugar: '50', ice: '100' };
  const recipe = brew(order);
  const { vessel, level, cubes: count } = recipe;
  const cubes = settleIce(createIce(count, vessel), recipe);
  const drink = DRINKS.coffee;
  const sheet = new Sheet(
    WIDTH,
    640,
    'Ly nước được tính như thế nào',
    `Ly cà phê sữa đá cỡ M: ${recipe.liquid} ml nước, ${count} viên đá, mực nước ${number(level, 1)} cm.`,
  );
  sheet.heading(
    'Bên trong một ly cà phê sữa đá',
    'Mọi con số trên hình lấy từ mã của quầy pha, cỡ M, đủ đá, ngọt 50%',
  );
  const scale = 33;
  const [cx, floor] = [214, 542];
  const x = (cm) => number3(cx + cm * scale);
  const y = (cm) => number3(floor - cm * scale);
  const radius = (cm) => vessel.bottom + ((vessel.top - vessel.bottom) * cm) / vessel.height;
  sheet.defs = `<linearGradient id="drink" x1="0" y1="${y(level)}" x2="0" y2="${y(0)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${hex(drink.top.scatter)}"/><stop offset=".5" stop-color="${hex(drink.top.scatter)}"/><stop offset=".72" stop-color="#a9784f"/><stop offset=".86" stop-color="${hex(drink.low.scatter)}"/><stop offset="1" stop-color="${hex(drink.low.scatter)}"/></linearGradient>`;
  sheet.path(
    `M${x(-radius(level))} ${y(level)}L${x(radius(level))} ${y(level)}L${x(vessel.bottom)} ${y(0)}L${x(-vessel.bottom)} ${y(0)}Z`,
    { fill: 'url(#drink)' },
  );
  for (const { x: px, y: py, turn } of cubes) {
    const half = (CUBE_EDGE / 2) * scale;
    sheet.add(
      `<rect x="${-half}" y="${-half}" width="${2 * half}" height="${2 * half}" rx="7" fill="{ice}" fill-opacity=".34" stroke="{ice}" stroke-opacity=".85" stroke-width="1.6" transform="translate(${x(px)} ${y(py)}) rotate(${number3((turn[2] * 57.3) % 90)})"/>`,
    );
  }
  const top = vessel.height;
  sheet.path(
    `M${x(-vessel.top)} ${y(top)}L${x(-vessel.bottom)} ${y(0)}V${y(-1) - 8}q0 8 8 8H${x(vessel.bottom) - 8}q8 0 8-8V${y(0)}L${x(vessel.top)} ${y(top)}`,
    { stroke: 'glass', width: 5 },
  );
  sheet.line(x(-vessel.bottom), y(0), x(vessel.bottom), y(0), 'glass', 2);
  const dimension = (x1, y1, x2, y2, label, tx, ty, anchor) => {
    const flat = y1 === y2;
    sheet.line(x1, y1, x2, y2, 'quiet', 1.2);
    for (const [px, py] of [
      [x1, y1],
      [x2, y2],
    ])
      sheet.line(
        px - (flat ? 0 : 5),
        py - (flat ? 5 : 0),
        px + (flat ? 0 : 5),
        py + (flat ? 5 : 0),
        'quiet',
        1.2,
      );
    sheet.text(label, tx, ty, { size: 13, anchor });
  };
  dimension(
    x(-vessel.top),
    y(top) - 22,
    x(vessel.top),
    y(top) - 22,
    `Miệng ${number(vessel.top * 2, 1)} cm`,
    cx,
    y(top) - 32,
    'middle',
  );
  dimension(
    x(vessel.top) + 24,
    y(level),
    x(vessel.top) + 24,
    y(0),
    `${number(level, 1)} cm`,
    x(vessel.top) + 34,
    (y(level) + y(0)) / 2 + 4,
    'start',
  );
  sheet.line(
    x(radius(level)) + 6,
    y(level),
    x(vessel.top) + 24,
    y(level),
    'quiet',
    1,
    'stroke-dasharray="3 3"',
  );
  dimension(
    x(-vessel.bottom),
    y(-1) + 22,
    x(vessel.bottom),
    y(-1) + 22,
    `Đáy ${number(vessel.bottom * 2, 1)} cm`,
    cx,
    y(-1) + 41,
    'middle',
  );

  const [left, wide] = [474, 414];
  const block = (title, top2) => sheet.text(title, left, top2, { size: 17, font: 'semibold' });
  block('Mực nước', 122);
  sheet.paragraph(
    `Lòng ly là hình nón cụt. Đổ ${recipe.liquid} ml nước cùng ${recipe.iceVolume} ml đá, chương trình giải ngược công thức thể tích để ra đúng ${number(level, 1)}\u00a0cm.`,
    left,
    145,
    wide,
    { color: 'quiet' },
  );

  block('Đá nổi', 226);
  sheet.paragraph(
    'Đá nhẹ hơn nước nên chỉ chìm 91,7% thể tích. Lực nổi, lực cản và va chạm được tính 120 lần mỗi giây.',
    left,
    249,
    wide - 96,
    { color: 'quiet' },
  );
  const cube = 58;
  sheet.rect(left + wide - cube, 236, cube, cube, 'ice', {
    radius: 5,
    extra: 'fill-opacity=".5" stroke="{glass}" stroke-width="1.5"',
  });
  sheet.rect(left + wide - cube, 236 + cube * 0.083, cube, cube * 0.917, 'e2e', {
    radius: 3,
    extra: 'fill-opacity=".38"',
  });
  sheet.line(
    left + wide - cube - 14,
    236 + cube * 0.083,
    left + wide + 8,
    236 + cube * 0.083,
    'e2e',
    1.6,
  );

  block('Khúc xạ', 336);
  sheet.paragraph(
    'Ly đầy nước là một thấu kính. Tia sáng đổi hướng ở hai mặt ly nên dòng chữ phía sau bị lật và phóng to.',
    left,
    359,
    wide - 176,
    { color: 'quiet' },
  );
  const lens = { x: left + wide - 78, y: 384, r: 46 };
  sheet.add(
    `<circle cx="${lens.x}" cy="${lens.y}" r="${lens.r}" fill="{e2e}" fill-opacity=".16" stroke="{glass}" stroke-width="2"/>`,
  );
  for (const offset of [-0.72, -0.36, 0, 0.36, 0.72]) {
    // Định luật Snell cho mặt tròn, chiết suất nước 1,33.
    const enter = Math.asin(offset);
    const inside = Math.asin(offset / 1.33);
    const entry = [lens.x - lens.r * Math.cos(enter), lens.y + lens.r * offset];
    const direction = enter - inside;
    const chord = 2 * lens.r * Math.cos(inside);
    const exit = [entry[0] + chord * Math.cos(direction), entry[1] - chord * Math.sin(direction)];
    const out = 2 * direction;
    const end = lens.x + 76;
    sheet.path(
      `M${number3(lens.x - 78)} ${number3(entry[1])}L${entry.map(number3).join(' ')}L${exit.map(number3).join(' ')}L${end} ${number3(exit[1] - (end - exit[0]) * Math.tan(out))}`,
      { stroke: 'accent', width: 1.5 },
    );
  }

  block('Màu nước', 470);
  sheet.paragraph(
    'Cà phê hút ánh sáng xanh lam trước, đỏ sau cùng. Vì vậy chỗ nước mỏng ở mép ly ngả nâu đỏ, giữa ly gần như đen.',
    left,
    493,
    wide - 196,
    { color: 'quiet' },
  );
  const plot = { x: left + wide - 172, y: 470, w: 136, h: 104 };
  sheet.line(plot.x, plot.y, plot.x, plot.y + plot.h, 'axis');
  sheet.line(plot.x, plot.y + plot.h, plot.x + plot.w, plot.y + plot.h, 'axis');
  sheet.text('Sáng còn lại', plot.x + 6, plot.y + 4, { size: 12, color: 'quiet' });
  sheet.text('0', plot.x, plot.y + plot.h + 17, { size: 12, color: 'quiet', anchor: 'middle' });
  sheet.text('Độ dày 6 cm', plot.x + plot.w, plot.y + plot.h + 17, {
    size: 12,
    color: 'quiet',
    anchor: 'end',
  });
  [
    ['library', 'Đỏ'],
    ['unit', 'Lục'],
    ['e2e', 'Lam'],
  ].forEach(([color, name], channel) => {
    const rate = drink.top.absorb[channel];
    const curve = Array.from({ length: 31 }, (_, index) => {
      const depth = (index / 30) * 6;
      return `${number3(plot.x + (depth / 6) * plot.w)} ${number3(plot.y + plot.h - Math.exp(-rate * depth) * (plot.h - 14))}`;
    });
    sheet.path(`M${curve.join('L')}`, { stroke: color, width: 2.2 });
    const end = plot.y + plot.h - Math.exp(-rate * 6) * (plot.h - 14);
    sheet.text(name, plot.x + plot.w + 6, end + [4, 1, 6][channel], { size: 12 });
  });
  return sheet;
}

/** Bộ sinh số giả ngẫu nhiên có hạt giống, để hình không đổi giữa các lần vẽ. */
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
  return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
};
const CUSTOMERS = 1000;

async function duplicates() {
  const sheet = new Sheet(
    WIDTH,
    440,
    'Xác suất trùng đơn theo tỉ lệ rớt gói',
    'Không giữ khóa, tỉ lệ khách bị ghi trùng đơn tăng theo tỉ lệ rớt gói và số lần gửi lại. Giữ khóa thì luôn bằng 0.',
  );
  sheet.heading(
    'Mạng rớt bao nhiêu thì khách bị tính tiền hai lần',
    `Đường là công thức xác suất, chấm là ${number(CUSTOMERS)} khách mô phỏng qua đúng mã gửi đơn của trang`,
  );
  const x = (loss) => 86 + (loss / 0.6) * 620;
  const y = (share) => 376 - (share / 0.5) * 260;
  const percent = (share) => `${number(share * 100)}%`;
  for (const tick of [0, 0.1, 0.2, 0.3, 0.4]) {
    sheet.line(86, y(tick), 706, y(tick), tick ? 'line' : 'axis');
    sheet.text(percent(tick), 74, y(tick) + 4, { size: 13, color: 'quiet', anchor: 'end' });
  }
  for (const tick of [0, 0.2, 0.4, 0.6])
    sheet.text(percent(tick), x(tick), 398, { size: 13, color: 'quiet', anchor: 'middle' });
  sheet.text('Khách bị ghi trùng đơn', 32, 104, { size: 13, color: 'quiet' });
  sheet.text('Tỉ lệ rớt gói mỗi chiều', 396, 422, { size: 13, color: 'quiet', anchor: 'middle' });
  const doubled = (loss, retries) =>
    arrivalOdds({ loss, retries })
      .slice(2)
      .reduce((sum, chance) => sum + chance, 0);
  for (const [retries, color] of [
    [1, 'e2e'],
    [2, 'api'],
    [4, 'library'],
  ]) {
    const curve = Array.from({ length: 61 }, (_, index) => {
      const loss = index / 100;
      return `${number3(x(loss))} ${number3(y(doubled(loss, retries)))}`;
    });
    sheet.path(`M${curve.join('L')}`, { stroke: color, width: 2.2 });
    for (const loss of [0.1, 0.2, 0.3, 0.4, 0.5]) {
      const random = seeded(retries * 1000 + loss * 100);
      let hit = 0;
      for (let customer = 0; customer < CUSTOMERS; customer++) {
        const { orders } = await deliver({
          luck: drawLuck({ loss, retries, random }),
          keyFor: String,
          place: (key) => ({ created: true, order: key }),
        });
        if (orders.length > 1) hit++;
      }
      sheet.add(
        `<circle cx="${number3(x(loss))}" cy="${number3(y(hit / CUSTOMERS))}" r="5" fill="{${color}}" stroke="{page}" stroke-width="2"/>`,
      );
    }
    sheet.text(`Gửi lại tối đa ${retries} lần`, 718, y(doubled(0.6, retries)) + 5, { size: 14 });
  }
  sheet.line(86, y(0), 706, y(0), 'good', 4);
  sheet.text('Giữ khóa chống trùng: 0%', 718, y(0) + 5, { size: 14, font: 'semibold' });
  return sheet;
}

function library() {
  const { functions } = data.library;
  const cases = functions.flatMap((entry) => entry.cases);
  const wrong = cases.filter(({ defect }) => defect).length;
  const sheet = new Sheet(
    WIDTH,
    142 + functions.length * 27,
    'Thư viện C# trước và sau khi viết lại',
    `Bản gốc sai ${wrong} trên ${cases.length} ca, bản viết lại đúng cả ${cases.length} ca.`,
  );
  sheet.heading(
    `Cùng ${cases.length} ca, hai bản thư viện C#`,
    `Bản gốc của học phần trả lời sai ${wrong} ca, bản viết lại đúng toàn bộ`,
  );
  const columns = [
    ['Bản gốc', 180, ({ defect }) => !defect],
    ['Bản viết lại', 556, () => true],
  ];
  for (const [title, left, passes] of columns) {
    sheet.text(title, left, 112, { size: 15, font: 'semibold' });
    functions.forEach(({ cases: rows }, row) => {
      rows.forEach((entry, index) => {
        const [cx, cy] = [left + index * 21, 124 + row * 27];
        const good = passes(entry);
        sheet.rect(cx, cy, 18, 18, good ? 'good' : 'bad', { radius: 3 });
        if (!good) sheet.path(`M${cx + 6} ${cy + 6}l6 6m0-6l-6 6`, { stroke: 'page', width: 1.8 });
      });
    });
  }
  functions.forEach(({ name }, row) => sheet.text(name, 32, 138 + row * 27, { size: 14 }));
  return sheet;
}

const SEVERITY = ['Thấp', 'Trung bình', 'Cao', 'Nghiêm trọng'];

function defects() {
  const versions = data.releases.map(({ version }) => version);
  const sheet = new Sheet(
    WIDTH,
    130 + data.defects.length * 46,
    'Vòng đời các lỗi tìm được',
    data.defects
      .map(({ id, title, found, fixed }) => `${id} ${title}: có từ ${found}, sửa ở ${fixed}`)
      .join('. '),
  );
  sheet.heading(
    `${data.defects.length} lỗi, tìm ra bằng cách nào và sống bao lâu`,
    'Vòng rỗng là phiên bản có lỗi, chấm đặc là phiên bản đã sửa',
  );
  const bottom = 118 + data.defects.length * 46;
  const x = (version) => 666 + versions.indexOf(version) * 66;
  versions.forEach((version) => {
    sheet.text(version, x(version), 104, { size: 13, color: 'quiet', anchor: 'middle' });
    sheet.line(x(version), 112, x(version), bottom - 12, 'line');
  });
  data.defects.forEach(({ id, title, severity, technique, found, fixed }, row) => {
    const y = 118 + row * 46;
    if (row) sheet.line(32, y - 4, WIDTH - 32, y - 4, 'line');
    sheet.text(id, 32, y + 16, { size: 13, color: 'quiet' });
    sheet.text(title, 96, y + 16, { size: 14, font: 'semibold' });
    sheet.text(technique, 96, y + 34, { size: 13, color: 'quiet' });
    const level = SEVERITY.indexOf(severity);
    SEVERITY.forEach((_, step) =>
      sheet.rect(548 + step * 11, y + 6, 8, 11, step <= level ? 'bad' : 'line', { radius: 1.5 }),
    );
    sheet.text(severity, 548, y + 34, { size: 13, color: 'quiet' });
    if (found !== fixed) {
      sheet.line(x(found), y + 19, x(fixed), y + 19, 'bad', 2.5);
      sheet.add(
        `<circle cx="${x(found)}" cy="${y + 19}" r="6" fill="{page}" stroke="{bad}" stroke-width="2.5"/>`,
      );
    }
    sheet.add(
      `<circle cx="${x(fixed)}" cy="${y + 19}" r="7.5" fill="{good}" stroke="{page}" stroke-width="2"/>`,
    );
  });
  return sheet;
}

function coverage() {
  const { files, total: sum } = data.coverage;
  const METRICS = [
    ['lines', 'Dòng'],
    ['branches', 'Nhánh'],
    ['functions', 'Hàm'],
  ];
  const gaps = files.filter((file) => METRICS.some(([key]) => file[key] < 100));
  const rows = [{ file: 'Toàn bộ mã máy chủ', ...sum, strong: true }, ...gaps];
  const sheet = new Sheet(
    WIDTH,
    156 + rows.length * 30,
    'Độ phủ mã nguồn',
    rows
      .map((row) => `${row.file}: ${METRICS.map(([key]) => `${row[key]}%`).join(', ')}`)
      .join('. '),
  );
  sheet.heading(
    'Độ phủ của mã máy chủ',
    `${files.length - gaps.length} trên ${files.length} tệp đạt 100% ở cả ba phép đo, dưới đây là các tệp còn lại`,
  );
  METRICS.forEach(([, name], index) =>
    sheet.text(name, 300 + index * 204, 110, { size: 13, color: 'quiet' }),
  );
  rows.forEach((row, index) => {
    const y = 122 + index * 30 + (index ? 10 : 0);
    sheet.text(row.file, 32, y + 14, { size: 14, font: row.strong ? 'semibold' : 'regular' });
    METRICS.forEach(([key], column) => {
      const left = 300 + column * 204;
      const width = (row[key] / 100) * 124;
      sheet.rect(left, y + 2, width, 15, 'good', { radius: 2 });
      if (row[key] < 100)
        sheet.rect(left + width + 1.5, y + 2, Math.max(1.5, 124 - width - 1.5), 15, 'bad', {
          radius: 1,
        });
      sheet.text(`${number(row[key], row[key] < 100 ? 1 : 0)}%`, left + 134, y + 14, {
        size: 13,
        color: 'quiet',
      });
    });
    if (row.strong) sheet.line(32, y + 28, WIDTH - 32, y + 28);
  });
  return sheet;
}

const DEVICES = {
  desktop: ['Máy tính, Chromium', 'e2e', 'Mọi luồng, tiếp cận, bố cục'],
  'pixel-7': ['Pixel 7, Chromium', 'e2e', 'Mọi luồng, cảm ứng'],
  'mobile-320': ['Màn hình 320 px, Chromium', 'e2e', 'Mọi luồng trên khổ hẹp nhất'],
  offline: ['Mất mạng, Chromium', 'e2e', 'Service worker, dung lượng'],
  firefox: ['Máy tính, Firefox', 'api', 'Các luồng chính'],
  webkit: ['Máy tính, WebKit', 'unit', 'Các luồng chính'],
};

function browsers() {
  const { projects, runs } = data.endToEnd;
  const sheet = new Sheet(
    WIDTH,
    470,
    'Sáu cấu hình trình duyệt',
    projects.map(({ name, runs: count }) => `${DEVICES[name][0]}: ${count} lượt`).join('. '),
  );
  sheet.heading(
    `${number(runs)} lượt chạy trên sáu cấu hình`,
    'Khung hình vẽ đúng tỉ lệ khổ màn hình được kiểm thử',
  );
  projects.forEach(({ name, runs: count }, index) => {
    const [title, color, scope] = DEVICES[name];
    const { width, height } = config.projects.find((entry) => entry.name === name).use.viewport;
    const left = 32 + (index % 3) * 292;
    const base = 222 + Math.floor(index / 3) * 184;
    const [w, h] = [width * 0.12, height * 0.12];
    sheet.rect(left, base - h, w, h, 'panel', {
      radius: width < 500 ? 7 : 4,
      extra: `stroke="{${color}}" stroke-width="2.5"`,
    });
    if (width >= 500) sheet.line(left, base - h + 11, left + w, base - h + 11, color, 1.5);
    const beside = left + w + 14;
    sheet.text(number(count), beside, base - 20, { size: 30, font: 'display' });
    sheet.text(`lượt, ${width} × ${height}`, beside, base - 1, { size: 12.5, color: 'quiet' });
    sheet.text(title, left, base + 25, { size: 14.5, font: 'semibold' });
    sheet.text(scope, left, base + 45, { size: 13, color: 'quiet' });
  });
  return sheet;
}

const CHARTS = {
  'thap-kiem-thu': pyramid,
  'phien-ban': releases,
  'truy-vet': trace,
  'dot-bien': mutation,
  tai: load,
  lighthouse,
  'ly-nuoc': anatomy,
  'gia-tri-bien': boundaries,
  'trung-don': duplicates,
  'thu-vien': library,
  loi: defects,
  'do-phu': coverage,
  'trinh-duyet': browsers,
};
const folder = new URL('../../docs/images/charts/', import.meta.url);
const check = process.argv.includes('--check');
fs.mkdirSync(folder, { recursive: true });
for (const [name, draw] of Object.entries(CHARTS)) {
  const sheet = await draw();
  for (const theme of ['light', 'dark']) {
    const file = new URL(`${name}${theme === 'dark' ? '-dark' : ''}.svg`, folder);
    const content = sheet.render(theme);
    if (!check) fs.writeFileSync(file, content);
    else if (fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n') !== content)
      throw new Error(`${file.pathname} đã cũ. Chạy npm run readme:charts rồi commit lại.`);
  }
}
console.log(`${check ? 'Khớp' : 'Đã vẽ'} ${Object.keys(CHARTS).length} biểu đồ cho README.`);
