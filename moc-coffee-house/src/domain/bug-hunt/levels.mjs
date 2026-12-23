/**
 * Dữ liệu trò chơi Săn lỗi. Mỗi màn gồm:
 * - `spec`: đặc tả người chơi được đọc;
 * - `inputs`, `output`: ô nhập và kiểu kết quả;
 * - `expected`: hàm đúng đặc tả;
 * - `variants`: các bản cài đặt có lỗi, mỗi lần chơi dùng một bản;
 * - `suite`: bộ ca mẫu phát hiện được mọi biến thể mà không có ca nào thừa;
 * - `lesson`: điều rút ra sau khi tìm thấy lỗi.
 */
const number = (name, label, min, max, value, step = 1, unit = '') => ({
  name,
  label,
  type: 'number',
  min,
  max,
  step,
  value,
  unit,
});
const choice = (name, label, options) => ({
  name,
  label,
  type: 'choice',
  options,
  value: options[0],
});
const YES_NO = ['Có', 'Không'];
const verdict = (yes, no) => ({ type: 'choice', options: [yes, no] });
const MONEY = { type: 'number', unit: 'đồng' };
const pick = (condition, [yes, no]) => (condition ? yes : no);

const QTY = ['Nhận', 'Từ chối'];
const PHONE = ['Hợp lệ', 'Không hợp lệ'];
const APPLY = ['Áp dụng', 'Không áp dụng'];

const minutesOf = (clock) => {
  const [hours, minutes] = clock.split(':').map(Number);
  return hours * 60 + minutes;
};
const inAfternoon =
  (from, until) =>
  ({ time }) =>
    pick(minutesOf(time) >= from && minutesOf(time) <= until, APPLY);

const freeShip = (rule) => (input) =>
  pick(rule(input.method === 'Giao hàng', input.subtotal >= 80_000, input.member === 'Có'), APPLY);

const TRANSITIONS = {
  'Đã nhận': { 'Bắt đầu pha': 'Đang pha', 'Giao xong': 'Đã nhận', 'Hủy đơn': 'Đã hủy' },
  'Đang pha': { 'Bắt đầu pha': 'Đang pha', 'Giao xong': 'Hoàn tất', 'Hủy đơn': 'Đang pha' },
  'Hoàn tất': { 'Bắt đầu pha': 'Hoàn tất', 'Giao xong': 'Hoàn tất', 'Hủy đơn': 'Hoàn tất' },
  'Đã hủy': { 'Bắt đầu pha': 'Đã hủy', 'Giao xong': 'Đã hủy', 'Hủy đơn': 'Đã hủy' },
};
const transition =
  (changes = {}) =>
  ({ state, event }) =>
    changes[`${state}/${event}`] ?? TRANSITIONS[state][event];

const daysIn =
  (isLeap) =>
  ({ month, year }) => {
    if (month === 2) return isLeap(year) ? 29 : 28;
    return [4, 6, 9, 11].includes(month) ? 30 : 31;
  };
const leap = (year) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

const totalOf =
  ({ threshold = (subtotal) => subtotal, rate = 0.1, cap = 30_000, free = 200_000 } = {}) =>
  ({ subtotal, promo }) => {
    const discount = promo === 'Có' ? Math.min(subtotal * rate, cap) : 0;
    const shipping = threshold(subtotal, discount) >= free ? 0 : 15_000;
    return subtotal - discount + shipping;
  };

export const LEVELS = Object.freeze([
  {
    id: 'so-luong',
    title: 'Mười ly là đủ',
    technique: 'Phân tích giá trị biên',
    spec: 'Mỗi món nhận từ 1 đến 10 ly, tính cả 1 và 10. Mọi số khác bị từ chối.',
    inputs: [number('qty', 'Số ly', -5, 30, 5)],
    output: verdict(...QTY),
    expected: ({ qty }) => pick(qty >= 1 && qty <= 10, QTY),
    variants: [
      { name: 'Nhận cả 11 ly', run: ({ qty }) => pick(qty >= 1 && qty <= 11, QTY) },
      { name: 'Từ chối đúng 10 ly', run: ({ qty }) => pick(qty >= 1 && qty < 10, QTY) },
      { name: 'Nhận cả 0 ly', run: ({ qty }) => pick(qty >= 0 && qty <= 10, QTY) },
      { name: 'Từ chối đúng 1 ly', run: ({ qty }) => pick(qty > 1 && qty <= 10, QTY) },
    ],
    suite: [{ qty: 0 }, { qty: 1 }, { qty: 10 }, { qty: 11 }],
    lesson:
      'Lỗi so sánh thường nằm sát mép: viết nhầm < thành <=. Giá trị ở giữa miền như 5 ly gần như không bao giờ phát hiện được, còn bốn giá trị quanh hai mép thì đủ.',
  },
  {
    id: 'phi-giao-hang',
    title: 'Ngưỡng miễn phí',
    technique: 'Phân tích giá trị biên',
    spec: 'Phí giao hàng là 15.000 đồng. Đơn có tiền hàng từ 200.000 đồng trở lên được miễn phí.',
    inputs: [number('subtotal', 'Tiền hàng', 30_000, 500_000, 120_000, 1_000, 'đồng')],
    output: MONEY,
    expected: ({ subtotal }) => (subtotal >= 200_000 ? 0 : 15_000),
    variants: [
      {
        name: 'Đúng 200.000 đồng vẫn thu phí',
        run: ({ subtotal }) => (subtotal > 200_000 ? 0 : 15_000),
      },
      {
        name: 'Miễn phí sớm từ 199.000 đồng',
        run: ({ subtotal }) => (subtotal >= 199_000 ? 0 : 15_000),
      },
    ],
    suite: [{ subtotal: 199_000 }, { subtotal: 200_000 }],
    lesson:
      'Cụm "từ … trở lên" luôn cần một ca đúng tại ngưỡng và một ca ngay dưới ngưỡng. Hai ca này bao trọn cả hai chiều sai của phép so sánh.',
  },
  {
    id: 'moc10',
    title: 'Trần giảm giá',
    technique: 'Phân vùng tương đương',
    spec: 'Mã MOC10 giảm 10% tiền hàng nhưng không quá 30.000 đồng. Nhập số tiền được giảm.',
    inputs: [number('subtotal', 'Tiền hàng', 30_000, 900_000, 300_000, 10_000, 'đồng')],
    output: MONEY,
    expected: ({ subtotal }) => Math.min(subtotal * 0.1, 30_000),
    variants: [
      { name: 'Quên áp trần', run: ({ subtotal }) => subtotal * 0.1 },
      {
        name: 'Luôn giảm 30.000 đồng',
        run: () => 30_000,
      },
      {
        name: 'Vượt trần thì không giảm',
        run: ({ subtotal }) => (subtotal * 0.1 > 30_000 ? 0 : subtotal * 0.1),
      },
    ],
    suite: [{ subtotal: 100_000 }, { subtotal: 400_000 }],
    lesson:
      'Đặc tả chia đầu vào thành hai vùng: dưới trần và vượt trần. Mỗi vùng chỉ cần một đại diện, vì mọi giá trị trong cùng một vùng được xử lý như nhau.',
  },
  {
    id: 'dien-thoai',
    title: 'Mười chữ số',
    technique: 'Phân vùng tương đương',
    spec: 'Số điện thoại hợp lệ gồm đúng 10 chữ số và bắt đầu bằng số 0. Không nhận ký tự khác.',
    inputs: [{ name: 'phone', label: 'Số điện thoại', type: 'text', value: '0912345678' }],
    output: verdict(...PHONE),
    expected: ({ phone }) => pick(/^0\d{9}$/.test(phone), PHONE),
    variants: [
      {
        name: 'Không kiểm tra phần thừa phía sau',
        run: ({ phone }) => pick(/^0\d{9}/.test(phone), PHONE),
      },
      {
        name: 'Không kiểm tra số 0 ở đầu',
        run: ({ phone }) => pick(/^\d{10}$/.test(phone), PHONE),
      },
      { name: 'Chỉ đếm độ dài', run: ({ phone }) => pick(/^0.{9}$/.test(phone), PHONE) },
      { name: 'Nhận cả 9 chữ số', run: ({ phone }) => pick(/^0\d{8,9}$/.test(phone), PHONE) },
    ],
    suite: [
      { phone: '09123456789' },
      { phone: '1912345678' },
      { phone: '09123A5678' },
      { phone: '091234567' },
    ],
    lesson:
      'Mỗi điều kiện trong đặc tả tạo ra một vùng không hợp lệ riêng: thừa, thiếu, sai đầu số, có chữ. Mỗi ca chỉ nên vi phạm đúng một điều kiện, nếu không lỗi này sẽ che lỗi kia.',
  },
  {
    id: 'size-l',
    title: 'Ly lớn, tiền lớn',
    technique: 'Kết hợp điều kiện',
    spec: 'Cà phê size M giá 45.000 đồng, size L cộng thêm 10.000 đồng cho mỗi ly. Tính tiền hàng.',
    inputs: [{ ...choice('size', 'Kích cỡ', ['M', 'L']) }, number('qty', 'Số ly', 1, 10, 1)],
    output: MONEY,
    expected: ({ size, qty }) => (45_000 + (size === 'L' ? 10_000 : 0)) * qty,
    variants: [
      {
        name: 'Phụ thu size L chỉ tính một lần',
        run: ({ size, qty }) => 45_000 * qty + (size === 'L' ? 10_000 : 0),
      },
      {
        name: 'Từ ly thứ hai tính theo giá size M',
        run: ({ size, qty }) => (qty > 1 ? 45_000 : 45_000 + (size === 'L' ? 10_000 : 0)) * qty,
      },
    ],
    suite: [{ size: 'L', qty: 2 }],
    lesson:
      'Thử riêng size L với một ly, hoặc riêng nhiều ly size M, đều cho kết quả đúng. Lỗi chỉ hiện khi hai điều kiện xảy ra cùng lúc, nên cần ca kết hợp.',
  },
  {
    id: 'gio-vang',
    title: 'Giờ vàng buổi chiều',
    technique: 'Giá trị biên theo thời gian',
    spec: 'Mã CHIEU20 áp dụng từ 14:00 đến trước 17:00. Đúng 14:00 thì được, đúng 17:00 thì không.',
    inputs: [{ name: 'time', label: 'Giờ đặt đơn', type: 'time', value: '10:00' }],
    output: verdict(...APPLY),
    expected: inAfternoon(14 * 60, 17 * 60 - 1),
    variants: [
      { name: 'Vẫn áp dụng lúc 17:00', run: inAfternoon(14 * 60, 17 * 60) },
      { name: 'Chưa áp dụng lúc 14:00', run: inAfternoon(14 * 60 + 1, 17 * 60 - 1) },
      { name: 'Kết thúc sớm một phút', run: inAfternoon(14 * 60, 17 * 60 - 2) },
      { name: 'Mở sớm một phút', run: inAfternoon(14 * 60 - 1, 17 * 60 - 1) },
    ],
    suite: [{ time: '13:59' }, { time: '14:00' }, { time: '16:59' }, { time: '17:00' }],
    lesson:
      'Khoảng thời gian thường mở ở một đầu. Chữ "trước" và "đến hết" khác nhau đúng một phút, và đó là phút khách hàng sẽ khiếu nại.',
  },
  {
    id: 'freeship',
    title: 'Ba điều kiện, tám ngả đường',
    technique: 'Bảng quyết định',
    spec: 'Miễn phí giao hàng khi khách chọn Giao hàng, và đơn từ 80.000 đồng hoặc khách là thành viên. Nhận tại quầy thì không áp dụng.',
    inputs: [
      choice('method', 'Hình thức', ['Giao hàng', 'Tại quầy']),
      number('subtotal', 'Tiền hàng', 30_000, 200_000, 100_000, 10_000, 'đồng'),
      choice('member', 'Thành viên', YES_NO),
    ],
    output: verdict(...APPLY),
    expected: freeShip((delivery, enough, member) => delivery && (enough || member)),
    variants: [
      {
        name: 'Thiếu ngoặc: thành viên nhận tại quầy vẫn được áp dụng',
        run: freeShip((delivery, enough, member) => (delivery && enough) || member),
      },
      {
        name: 'Viết "và" thay cho "hoặc"',
        run: freeShip((delivery, enough, member) => delivery && enough && member),
      },
      {
        name: 'Bỏ quên quyền lợi thành viên',
        run: freeShip((delivery, enough) => delivery && enough),
      },
      {
        name: 'Bỏ quên hình thức nhận món',
        run: freeShip((delivery, enough, member) => enough || member),
      },
      { name: 'Bỏ quên mức tối thiểu', run: freeShip((delivery) => delivery) },
    ],
    suite: [
      { method: 'Tại quầy', subtotal: 50_000, member: 'Có' },
      { method: 'Giao hàng', subtotal: 50_000, member: 'Có' },
      { method: 'Giao hàng', subtotal: 50_000, member: 'Không' },
    ],
    lesson:
      'Ba điều kiện đúng/sai tạo thành tám dòng trong bảng quyết định. Chọn những dòng mà chỉ đổi một điều kiện là kết quả đổi theo, bạn sẽ bắt được cả lỗi thiếu ngoặc lẫn lỗi nhầm "và" với "hoặc".',
  },
  {
    id: 'trang-thai-don',
    title: 'Hủy đơn đúng lúc',
    technique: 'Chuyển trạng thái',
    spec: 'Đơn đi theo thứ tự Đã nhận, Đang pha, Hoàn tất. Chỉ hủy được khi Đã nhận. Chỉ giao xong được khi Đang pha. Thao tác không hợp lệ thì trạng thái giữ nguyên.',
    inputs: [
      choice('state', 'Đơn đang ở', Object.keys(TRANSITIONS)),
      choice('event', 'Thao tác', ['Bắt đầu pha', 'Giao xong', 'Hủy đơn']),
    ],
    output: { type: 'choice', options: Object.keys(TRANSITIONS) },
    expected: transition(),
    variants: [
      { name: 'Hủy được đơn đang pha', run: transition({ 'Đang pha/Hủy đơn': 'Đã hủy' }) },
      { name: 'Đơn đã hủy pha lại được', run: transition({ 'Đã hủy/Bắt đầu pha': 'Đang pha' }) },
      { name: 'Hủy được đơn hoàn tất', run: transition({ 'Hoàn tất/Hủy đơn': 'Đã hủy' }) },
      { name: 'Giao xong khi chưa pha', run: transition({ 'Đã nhận/Giao xong': 'Hoàn tất' }) },
    ],
    suite: [
      { state: 'Đang pha', event: 'Hủy đơn' },
      { state: 'Đã hủy', event: 'Bắt đầu pha' },
      { state: 'Hoàn tất', event: 'Hủy đơn' },
      { state: 'Đã nhận', event: 'Giao xong' },
    ],
    lesson:
      'Lập trình viên thường chỉ thử các bước đi đúng. Người kiểm thử lập bảng trạng thái × thao tác rồi thử những ô không hợp lệ, nơi hệ thống phải biết đứng yên.',
  },
  {
    id: 'ngay-trong-thang',
    title: 'Tháng hai của năm 1900',
    technique: 'Quy tắc và ngoại lệ',
    spec: 'Trả về số ngày trong tháng. Năm nhuận chia hết cho 4 nhưng không chia hết cho 100, trừ các năm chia hết cho 400.',
    inputs: [number('month', 'Tháng', 1, 12, 1), number('year', 'Năm', 1800, 2400, 2026)],
    output: { type: 'number', unit: 'ngày' },
    expected: daysIn(leap),
    variants: [
      { name: 'Quên ngoại lệ chia hết cho 100', run: daysIn((year) => year % 4 === 0) },
      {
        name: 'Quên ngoại lệ chia hết cho 400',
        run: daysIn((year) => year % 4 === 0 && year % 100 !== 0),
      },
      { name: 'Không có năm nhuận', run: daysIn(() => false) },
    ],
    suite: [
      { month: 2, year: 1900 },
      { month: 2, year: 2000 },
    ],
    lesson:
      'Quy tắc có ngoại lệ, và ngoại lệ lại có ngoại lệ. Mỗi tầng cần một ca riêng: 1900 kiểm tra quy tắc 100 năm, 2000 kiểm tra quy tắc 400 năm.',
  },
  {
    id: 'trum-cuoi',
    title: 'Trùm cuối: hai quy tắc chạm nhau',
    technique: 'Tương tác giữa các quy tắc',
    spec: 'MOC10 giảm 10% tiền hàng, tối đa 30.000 đồng. Phí giao 15.000 đồng, miễn phí khi tiền hàng trước giảm từ 200.000 đồng. Tính tổng phải trả.',
    inputs: [
      number('subtotal', 'Tiền hàng', 30_000, 500_000, 100_000, 10_000, 'đồng'),
      choice('promo', 'Dùng MOC10', ['Không', 'Có']),
    ],
    output: MONEY,
    expected: totalOf(),
    variants: [
      {
        name: 'Xét ngưỡng miễn phí trên tiền hàng sau giảm',
        run: totalOf({ threshold: (subtotal, discount) => subtotal - discount }),
      },
      {
        name: 'Có mã thì ngưỡng miễn phí tăng thành 220.000 đồng',
        run: totalOf({
          threshold: (subtotal, discount) => (discount ? subtotal - 20_000 : subtotal),
        }),
      },
    ],
    suite: [{ subtotal: 200_000, promo: 'Có' }],
    lesson:
      'Từng quy tắc đứng riêng đều đúng. Lỗi nằm ở chỗ hai quy tắc gặp nhau, nên hãy đặt ca kiểm thử ngay tại biên của quy tắc này trong lúc quy tắc kia đang có hiệu lực.',
  },
]);
