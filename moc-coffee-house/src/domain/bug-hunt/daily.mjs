import { LEVELS } from './levels.mjs';

const DAY_MS = 86_400_000;
const VIETNAM_OFFSET_MS = 7 * 3_600_000;
const FIRST_DAY = Date.UTC(2026, 11, 24) / DAY_MS;

/** Số thứ tự của ngày theo lịch Việt Nam; ngày 24/12/2026 là số 1. */
export const dayNumber = (now) =>
  Math.floor((now.getTime() + VIETNAM_OFFSET_MS) / DAY_MS) - FIRST_DAY + 1;

function scramble(value) {
  let hash = Math.imul(value ^ 0x9e3779b9, 2654435761);
  hash = Math.imul(hash ^ (hash >>> 15), 2246822519);
  return (hash ^ (hash >>> 13)) >>> 0;
}

/**
 * Lỗi của ngày: ai mở trang trong cùng một ngày cũng gặp cùng một màn và cùng một biến thể.
 * Màn đi lần lượt qua cả danh sách nên mười ngày liền không ngày nào lặp màn.
 */
export function dailyBug(now) {
  const day = dayNumber(now);
  const size = LEVELS.length;
  const level = LEVELS[(((day * 7) % size) + size) % size];
  return { day, level, variant: scramble(day) % level.variants.length };
}

const EMPTY = Object.freeze({ last: 0, streak: 0, best: 0, stars: 0 });

/** Đọc lại thành tích từ trình duyệt, bỏ qua dữ liệu hỏng. */
export function restoreDaily(stored) {
  const fields = Object.keys(EMPTY);
  const valid =
    stored && fields.every((name) => Number.isInteger(stored[name]) && stored[name] >= 0);
  return valid ? Object.fromEntries(fields.map((name) => [name, stored[name]])) : { ...EMPTY };
}

/** Ghi một lần bắt được lỗi. Chơi lại trong ngày không cộng thêm chuỗi ngày. */
export function recordDaily(record, day, stars) {
  if (record.last === day) return { ...record, stars: Math.max(record.stars, stars) };
  const streak = record.last === day - 1 ? record.streak + 1 : 1;
  return { last: day, streak, best: Math.max(record.best, streak), stars };
}

/** Chuỗi ngày còn hiệu lực: bỏ lỡ trọn một ngày thì về 0. */
export const liveStreak = (record, day) => (record.last >= day - 1 ? record.streak : 0);
