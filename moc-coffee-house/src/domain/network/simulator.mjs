/**
 * Mô phỏng một khách đặt đơn qua đường truyền hay rớt gói. Thời gian là đồng hồ ảo, còn việc
 * ghi đơn do hàm `place` đảm nhận, nên trang web có thể cắm thẳng dịch vụ đơn hàng thật vào.
 */
export const TIMEOUT_MS = 2000;
export const MAX_RETRIES = 5;
const TRAVEL = Object.freeze({ min: 180, spread: 620 });
/** Gói tin rơi ở quãng này của đường đi; chỉ ảnh hưởng tới hình vẽ. */
const DROP_AT = 0.55;

function check({ loss, retries }) {
  if (!(loss >= 0 && loss < 1)) throw new RangeError('Tỉ lệ rớt gói phải từ 0 tới dưới 1.');
  if (!Number.isInteger(retries) || retries < 0 || retries > MAX_RETRIES)
    throw new RangeError(`Số lần gửi lại phải là số nguyên từ 0 đến ${MAX_RETRIES}.`);
}

/** Gieo trước may rủi cho mọi lần gửi, để hai cách làm được so sánh trên cùng một vận mạng. */
export function drawLuck({ loss, retries, random = Math.random }) {
  check({ loss, retries });
  return Array.from({ length: retries + 1 }, () => ({
    requestLost: random() < loss,
    responseLost: random() < loss,
    outbound: TRAVEL.min + random() * TRAVEL.spread,
    inbound: TRAVEL.min + random() * TRAVEL.spread,
  }));
}

/**
 * Gửi đơn cho tới khi nhận được xác nhận hoặc hết lượt.
 * `keyFor(attempt)` quyết định khóa chống trùng: trả về cùng một giá trị nghĩa là giữ khóa cũ.
 */
export async function deliver({ luck, place, keyFor }) {
  const events = [];
  const orders = [];
  let at = 0;
  for (const [attempt, { requestLost, responseLost, outbound, inbound }] of luck.entries()) {
    events.push({ type: 'send', attempt, at, until: at + outbound * (requestLost ? DROP_AT : 1) });
    if (requestLost) events.push({ type: 'request-lost', attempt, at: at + outbound * DROP_AT });
    else {
      const arrived = at + outbound;
      const { created, order } = await place(keyFor(attempt));
      if (created) orders.push(order);
      events.push({ type: 'arrive', attempt, at: arrived, created, order });
      const landed = arrived + inbound * (responseLost ? DROP_AT : 1);
      events.push({ type: 'reply', attempt, at: arrived, until: landed });
      if (!responseLost) {
        events.push({ type: 'confirm', attempt, at: landed });
        return { confirmed: true, events, orders, duration: landed };
      }
      events.push({ type: 'response-lost', attempt, at: landed });
    }
    at += TIMEOUT_MS;
    events.push({ type: attempt === luck.length - 1 ? 'give-up' : 'timeout', attempt, at });
  }
  return { confirmed: false, events, orders, duration: at };
}

/**
 * Phân phối lý thuyết của số lần yêu cầu tới được máy chủ, cũng là số đơn mỗi khách bị ghi khi
 * không có khóa chống trùng. Phần tử thứ `k` là xác suất có đúng `k` đơn.
 */
export function arrivalOdds({ loss, retries }) {
  check({ loss, retries });
  const done = new Array(retries + 2).fill(0);
  let waiting = [1];
  for (let attempt = 0; attempt <= retries; attempt++) {
    const next = new Array(waiting.length + 1).fill(0);
    waiting.forEach((chance, count) => {
      next[count] += chance * loss;
      next[count + 1] += chance * (1 - loss) * loss;
      done[count + 1] += chance * (1 - loss) ** 2;
    });
    waiting = next;
  }
  return done.map((chance, count) => chance + (waiting[count] ?? 0));
}

/** Đếm số khách có 0, 1, 2… đơn từ danh sách số đơn của từng khách. */
export function tally(counts) {
  const table = [];
  for (const count of counts) table[count] = (table[count] ?? 0) + 1;
  return Array.from(table, (value) => value ?? 0);
}
