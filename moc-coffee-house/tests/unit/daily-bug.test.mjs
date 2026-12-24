import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  dailyBug,
  dayNumber,
  liveStreak,
  recordDaily,
  restoreDaily,
} from '../../src/domain/bug-hunt/daily.mjs';
import { LEVELS } from '../../src/domain/bug-hunt/levels.mjs';

const at = (text) => new Date(`${text}+07:00`);
const dayAfter = (days) => new Date(at('2026-12-24T09:00:00').getTime() + days * 86_400_000);
const EMPTY = { last: 0, streak: 0, best: 0, stars: 0 };

describe('Lỗi của ngày', () => {
  test('BH33 [RQ15] Ngày đổi lúc nửa đêm giờ Việt Nam', () => {
    assert.equal(dayNumber(at('2026-12-23T23:59:59')), 0);
    assert.equal(dayNumber(at('2026-12-24T00:00:00')), 1);
    assert.equal(dayNumber(at('2026-12-24T23:59:59')), 1);
    assert.equal(dayNumber(at('2026-12-25T00:00:00')), 2);
  });
  test('BH34 [RQ15] Cùng ngày thì ai cũng gặp cùng màn và cùng biến thể', () => {
    const morning = dailyBug(at('2026-12-31T00:00:01'));
    const night = dailyBug(at('2026-12-31T23:59:58'));
    assert.deepEqual(
      [morning.day, morning.level.id, morning.variant],
      [night.day, night.level.id, night.variant],
    );
  });
  test('BH35 [RQ15] Mười ngày liên tiếp đi qua đủ mười màn, kể cả ngày trước mốc đầu', () => {
    for (const start of [-30, 0, 365]) {
      const seen = new Set(
        Array.from(
          { length: LEVELS.length },
          (_, index) => dailyBug(dayAfter(start + index)).level.id,
        ),
      );
      assert.equal(seen.size, LEVELS.length);
    }
  });
  test('BH36 [RQ15] Biến thể luôn tồn tại và trong một năm mọi biến thể đều được dùng', () => {
    const used = new Set();
    for (let day = 0; day < 400; day++) {
      const { level, variant } = dailyBug(dayAfter(day));
      assert.ok(level.variants[variant]);
      used.add(`${level.id}/${variant}`);
    }
    assert.equal(
      used.size,
      LEVELS.reduce((sum, level) => sum + level.variants.length, 0),
    );
  });
  test('BH37 [RQ15] Chơi ngày kế tiếp thì chuỗi tăng, bỏ một ngày thì tính lại từ 1', () => {
    const first = recordDaily(EMPTY, 5, 2);
    assert.deepEqual(first, { last: 5, streak: 1, best: 1, stars: 2 });
    const second = recordDaily(first, 6, 3);
    assert.deepEqual(second, { last: 6, streak: 2, best: 2, stars: 3 });
    assert.deepEqual(recordDaily(second, 8, 1), { last: 8, streak: 1, best: 2, stars: 1 });
  });
  test('BH38 [RQ15] Chơi lại trong ngày chỉ giữ số sao cao nhất', () => {
    const first = recordDaily(EMPTY, 5, 2);
    assert.deepEqual(recordDaily(first, 5, 3), { last: 5, streak: 1, best: 1, stars: 3 });
    assert.deepEqual(recordDaily(first, 5, 1), first);
  });
  test('BH39 [RQ15] Chuỗi còn sống tới hết ngày hôm sau', () => {
    const record = { last: 5, streak: 4, best: 4, stars: 3 };
    assert.deepEqual(
      [5, 6, 7].map((day) => liveStreak(record, day)),
      [4, 4, 0],
    );
  });
  test('BH40 [RQ15] Dữ liệu hỏng trong trình duyệt trở về trạng thái trống', () => {
    const good = { last: 3, streak: 2, best: 2, stars: 1 };
    assert.deepEqual(restoreDaily({ ...good, extra: 'x' }), good);
    assert.deepEqual(restoreDaily({ ...good, stars: 0 }), { ...good, stars: 0 });
    for (const bad of [
      null,
      'chuỗi',
      {},
      { ...good, streak: -1 },
      { ...good, best: 1.5 },
      { ...good, stars: '3' },
    ])
      assert.deepEqual(restoreDaily(bad), EMPTY);
  });
  test('BH41 [RQ15] Lịch 30 ngày đầu cố định, bản cập nhật không được đổi lỗi giữa ngày', () => {
    const variants = Array.from({ length: 30 }, (_, day) => dailyBug(dayAfter(day)).variant);
    assert.equal(variants.join(''), '211010013221000211233010120212');
  });
});
