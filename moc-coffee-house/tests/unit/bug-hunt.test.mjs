import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  chooseVariant,
  findLevel,
  gradeSuite,
  killMatrix,
  parOf,
  rankFor,
  readExpected,
  readInput,
  restoreProgress,
  runTest,
  starsFor,
  totalStars,
  VERDICT,
} from '../../src/domain/bug-hunt/engine.mjs';
import { LEVELS } from '../../src/domain/bug-hunt/levels.mjs';

const qty = findLevel('so-luong');
const defaults = (level) =>
  Object.fromEntries(level.inputs.map((field) => [field.name, field.value]));
const passes = (count, verdict = VERDICT.pass) =>
  Array.from({ length: count }, () => ({ verdict }));

describe('Dữ liệu các màn chơi', () => {
  test('BH01 [RQ15] Bộ ca mẫu của mỗi màn bắt được mọi biến thể lỗi', () => {
    for (const level of LEVELS) assert.equal(gradeSuite(level, level.suite).score, 1, level.id);
  });
  test('BH02 [RQ15] Bộ ca mẫu không có ca thừa: bỏ ca nào cũng lọt lỗi', () => {
    for (const level of LEVELS)
      level.suite.forEach((_, dropped) => {
        const rest = level.suite.filter((_, index) => index !== dropped);
        assert.ok(gradeSuite(level, rest).score < 1, `${level.id} bỏ ca ${dropped + 1}`);
      });
  });
  test('BH03 [RQ15] Đầu vào điền sẵn không làm lộ lỗi nào', () => {
    for (const level of LEVELS)
      assert.equal(gradeSuite(level, [defaults(level)]).killed, 0, level.id);
  });
  test('BH04 [RQ15] Mọi ca mẫu đều nhập được qua biểu mẫu', () => {
    for (const level of LEVELS)
      for (const input of level.suite) assert.deepEqual(readInput(level, input), input);
  });
  test('BH05 [RQ15] Kết quả đúng luôn nằm trong các lựa chọn của người chơi', () => {
    for (const level of LEVELS.filter((entry) => entry.output.options))
      for (const input of [defaults(level), ...level.suite])
        assert.ok(level.output.options.includes(level.expected(input)), level.id);
  });
  test('BH06 [RQ15] Định danh màn và tên biến thể không trùng nhau', () => {
    assert.equal(new Set(LEVELS.map((level) => level.id)).size, LEVELS.length);
    for (const level of LEVELS)
      assert.equal(new Set(level.variants.map((entry) => entry.name)).size, level.variants.length);
  });
});

describe('Đặc tả trong trò chơi', () => {
  for (const [id, levelId, input, expected] of [
    ['BH07', 'ngay-trong-thang', { month: 2, year: 1900 }, 28],
    ['BH08', 'ngay-trong-thang', { month: 2, year: 2000 }, 29],
    ['BH09', 'ngay-trong-thang', { month: 4, year: 2026 }, 30],
    ['BH10', 'gio-vang', { time: '16:59' }, 'Áp dụng'],
    ['BH11', 'gio-vang', { time: '17:00' }, 'Không áp dụng'],
    ['BH12', 'trum-cuoi', { subtotal: 200_000, promo: 'Có' }, 180_000],
    ['BH13', 'trum-cuoi', { subtotal: 190_000, promo: 'Không' }, 205_000],
    ['BH14', 'freeship', { method: 'Tại quầy', subtotal: 200_000, member: 'Có' }, 'Không áp dụng'],
    ['BH15', 'trang-thai-don', { state: 'Đang pha', event: 'Giao xong' }, 'Hoàn tất'],
    ['BH16', 'size-l', { size: 'L', qty: 2 }, 110_000],
  ])
    test(`${id} [RQ15] Màn ${levelId} trả ${expected} với ${Object.values(input).join(', ')}`, () => {
      assert.equal(findLevel(levelId).expected(input), expected);
    });
});

describe('Luật chơi', () => {
  test('BH17 [RQ15] Chỉ tính là tìm thấy lỗi khi người chơi nói đúng kết quả mong đợi', () => {
    const run = (value, expected) => runTest(qty, 0, { input: { qty: value }, expected }).verdict;
    assert.equal(run(11, 'Từ chối'), VERDICT.bug);
    assert.equal(run(11, 'Nhận'), VERDICT.wrongOracle);
    assert.equal(run(10, 'Nhận'), VERDICT.pass);
  });
  for (const [id, count, extra, stars] of [
    ['BH18', 4, [], 3],
    ['BH19', 5, [], 2],
    ['BH20', 8, [], 2],
    ['BH21', 9, [], 1],
    ['BH22', 2, passes(1, VERDICT.wrongOracle), 2],
    ['BH23', 20, passes(1, VERDICT.wrongOracle), 1],
  ])
    test(`${id} [RQ15] ${count + extra.length} ca${extra.length ? ', có ca đọc nhầm đặc tả,' : ''} được ${stars} sao`, () => {
      assert.equal(starsFor(qty, [...passes(count), ...extra]), stars);
    });
  test('BH24 [RQ15] Màn chỉ cần một ca vẫn cho hai lần thử để đạt ba sao', () => {
    assert.equal(parOf(findLevel('trum-cuoi')), 2);
    assert.equal(parOf(qty), 4);
  });
  test('BH25 [RQ15] Bộ ca thiếu không được sao, bộ ca dư bị giảm sao', () => {
    const extra = [{ qty: 5 }, { qty: 6 }, { qty: 7 }];
    assert.equal(gradeSuite(qty, qty.suite.slice(1)).stars, 0);
    assert.equal(gradeSuite(qty, qty.suite).stars, 3);
    assert.equal(gradeSuite(qty, [...qty.suite, ...extra.slice(1)]).stars, 2);
    assert.equal(gradeSuite(qty, [...qty.suite, ...extra]).stars, 1);
  });
  test('BH26 [RQ15] Ma trận ghi rõ ca nào bắt được biến thể nào', () => {
    assert.deepEqual(
      killMatrix(qty, qty.suite).map((row) => row.kills.indexOf(true)),
      [3, 2, 0, 1],
    );
  });
  test('BH27 [RQ15] Lượt mới ưu tiên biến thể chưa bắt được', () => {
    const caught = ['so-luong/0', 'so-luong/1', 'so-luong/3'];
    for (const random of [0, 0.5, 0.999])
      assert.equal(
        chooseVariant(qty, caught, () => random),
        2,
      );
    assert.equal(
      chooseVariant(qty, [...caught, 'so-luong/2'], () => 0.999),
      3,
    );
  });
  test('BH28 [RQ15] Giá trị ngoài miền hoặc bỏ trống được báo rõ', () => {
    for (const value of ['', '1.5', 'abc', '31', '-6'])
      assert.throws(() => readInput(qty, { qty: value }), RangeError, value);
    assert.throws(() => readInput(qty, {}), { message: 'Nhập số ly.' });
    assert.throws(() => readInput(findLevel('phi-giao-hang'), { subtotal: '1' }), {
      message: 'Tiền hàng phải là số nguyên từ 30.000 đến 500.000.',
    });
    assert.throws(() => readExpected(qty, undefined), { message: /kết quả bạn mong đợi/ });
    assert.throws(() => readExpected(qty, '  '), { message: /kết quả bạn mong đợi/ });
    assert.throws(() => readExpected(findLevel('moc10'), 'ba mươi'), { message: /phải là một số/ });
  });
  test('BH31 [RQ15] Giá trị ở đúng hai mép của ô nhập được chấp nhận, khoảng trắng bị bỏ', () => {
    assert.deepEqual(readInput(qty, { qty: '-5' }), { qty: -5 });
    assert.deepEqual(readInput(qty, { qty: ' 30 ' }), { qty: 30 });
    assert.deepEqual(readInput(findLevel('dien-thoai'), { phone: ' 0912345678 ' }), {
      phone: '0912345678',
    });
    assert.equal(readExpected(findLevel('moc10'), ' 0 '), 0);
    assert.equal(readExpected(qty, ' Nhận '), 'Nhận');
  });
  test('BH32 [RQ15] Kết luận của ca trùng với tên lớp hiển thị trên giao diện', () => {
    assert.deepEqual({ ...VERDICT }, { wrongOracle: 'wrong-oracle', pass: 'pass', bug: 'bug' });
  });
  test('BH29 [RQ15] Tiến độ hỏng hoặc bị sửa tay chỉ giữ lại phần hợp lệ', () => {
    for (const junk of [null, 'x', 7, [], { hunt: null, design: 3, caught: {} }])
      assert.deepEqual(restoreProgress(junk), { hunt: {}, design: {}, caught: [] });
    const progress = restoreProgress({
      hunt: { 'so-luong': 3, moc10: 99, 'khong-co': 3 },
      design: { moc10: 2 },
      caught: ['so-luong/0', 'so-luong/0', 'so-luong/99', 5],
    });
    assert.deepEqual(progress, {
      hunt: { 'so-luong': 3 },
      design: { moc10: 2 },
      caught: ['so-luong/0'],
    });
    assert.equal(totalStars(progress.hunt), 3);
  });
  test('BH30 [RQ15] Cấp bậc đổi đúng tại từng mốc sao', () => {
    const changes = [];
    for (let stars = 0; stars <= 30; stars++)
      if (rankFor(stars) !== changes.at(-1)?.[1]) changes.push([stars, rankFor(stars)]);
    assert.deepEqual(changes, [
      [0, 'Người mới cầm kính lúp'],
      [6, 'Thợ săn tập sự'],
      [15, 'Kiểm thử viên sắc sảo'],
      [24, 'Thợ săn lão luyện'],
      [30, 'Bậc thầy kiểm thử'],
    ]);
  });
});
