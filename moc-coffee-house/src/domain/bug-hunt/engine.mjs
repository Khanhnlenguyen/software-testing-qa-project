import { LEVELS } from './levels.mjs';

export const VERDICT = Object.freeze({
  wrongOracle: 'wrong-oracle',
  pass: 'pass',
  bug: 'bug',
});
const RANKS = [
  [30, 'Bậc thầy kiểm thử'],
  [24, 'Thợ săn lão luyện'],
  [15, 'Kiểm thử viên sắc sảo'],
  [6, 'Thợ săn tập sự'],
  [0, 'Người mới cầm kính lúp'],
];

export const findLevel = (id) => LEVELS.find((level) => level.id === id);

/** Chuyển giá trị thô từ biểu mẫu thành đầu vào của màn chơi, hoặc báo lỗi dễ hiểu. */
export function readInput(level, raw) {
  const input = {};
  for (const field of level.inputs) {
    const text = String(raw[field.name] ?? '').trim();
    if (!text) throw new RangeError(`Nhập ${field.label.toLowerCase()}.`);
    if (field.type === 'number') {
      const value = Number(text);
      if (!Number.isInteger(value) || value < field.min || value > field.max)
        throw new RangeError(
          `${field.label} phải là số nguyên từ ${field.min.toLocaleString('vi-VN')} đến ${field.max.toLocaleString('vi-VN')}.`,
        );
      input[field.name] = value;
    } else input[field.name] = text;
  }
  return input;
}

export function readExpected(level, raw) {
  const text = String(raw ?? '').trim();
  if (!text) throw new RangeError('Cho biết kết quả bạn mong đợi theo đặc tả.');
  if (level.output.type !== 'number') return text;
  const value = Number(text);
  if (!Number.isFinite(value)) throw new RangeError('Kết quả mong đợi phải là một số.');
  return value;
}

/**
 * Chạy một ca kiểm thử. Ca chỉ có giá trị khi kết quả mong đợi suy ra đúng từ đặc tả;
 * người chơi không thể tìm lỗi bằng cách chép lại kết quả thực tế.
 */
export function runTest(level, variant, { input, expected }) {
  const truth = level.expected(input);
  const actual = level.variants[variant].run(input);
  let verdict = VERDICT.pass;
  if (expected !== truth) verdict = VERDICT.wrongOracle;
  else if (actual !== truth) verdict = VERDICT.bug;
  return { input, expected, actual, verdict };
}

/** Bảng biến thể × ca kiểm thử. Ô đúng nghĩa là ca đó phát hiện được biến thể. */
export function killMatrix(level, inputs) {
  return level.variants.map(({ name, run }) => ({
    name,
    kills: inputs.map((input) => run(input) !== level.expected(input)),
  }));
}

/** Số ca được dùng để đạt ba sao. Màn chỉ cần một ca vẫn cho thêm một lần thử. */
export const parOf = (level) => Math.max(2, level.suite.length);

/** Chế độ săn: càng ít ca càng nhiều sao, hiểu sai đặc tả bị trừ một sao. */
export function starsFor(level, tests) {
  const par = parOf(level);
  const base = tests.length <= par ? 3 : tests.length <= par * 2 ? 2 : 1;
  const misread = tests.some((test) => test.verdict === VERDICT.wrongOracle);
  return Math.max(1, base - (misread ? 1 : 0));
}

/** Chế độ thiết kế: chấm một bộ ca trên toàn bộ biến thể cùng lúc, như kiểm thử đột biến. */
export function gradeSuite(level, inputs) {
  const matrix = killMatrix(level, inputs);
  const killed = matrix.filter(({ kills }) => kills.includes(true)).length;
  const extra = inputs.length - level.suite.length;
  let stars = 0;
  if (killed === matrix.length) stars = extra <= 0 ? 3 : extra <= 2 ? 2 : 1;
  return { matrix, killed, total: matrix.length, score: killed / matrix.length, stars };
}

/** Chọn biến thể cho lượt chơi mới, ưu tiên những lỗi chưa bắt được. */
export function chooseVariant(level, caught, random = Math.random) {
  const all = level.variants.map((_, index) => index);
  const fresh = all.filter((index) => !caught.includes(`${level.id}/${index}`));
  const pool = fresh.length ? fresh : all;
  return pool[Math.floor(random() * pool.length)];
}

/** Lọc tiến độ đọc từ trình duyệt: chỉ giữ những gì còn khớp với danh sách màn chơi. */
export function restoreProgress(stored) {
  const progress = { hunt: {}, design: {}, caught: [] };
  for (const level of LEVELS)
    for (const mode of ['hunt', 'design']) {
      const stars = stored?.[mode]?.[level.id];
      if ([1, 2, 3].includes(stars)) progress[mode][level.id] = stars;
    }
  const known = new Set(
    LEVELS.flatMap((level) => level.variants.map((_, index) => `${level.id}/${index}`)),
  );
  if (Array.isArray(stored?.caught))
    progress.caught = [...new Set(stored.caught)].filter((key) => known.has(key));
  return progress;
}

export const totalStars = (record) => Object.values(record).reduce((sum, stars) => sum + stars, 0);

export const rankFor = (stars) => RANKS.find(([minimum]) => stars >= minimum)[1];
