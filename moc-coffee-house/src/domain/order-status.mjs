/**
 * Trạng thái đơn được suy ra từ thời điểm đặt, không cần tiến trình nền cập nhật.
 * Mốc thời gian được rút ngắn để người dùng thử thấy trọn hành trình trong 3 phút.
 */
const SECOND = 1000;

export const STATUS_LABELS = Object.freeze({
  received: 'Đã nhận đơn',
  preparing: 'Đang pha chế',
  delivering: 'Đang giao',
  ready: 'Sẵn sàng tại quầy',
  completed: 'Hoàn tất',
  cancelled: 'Đã hủy',
});

const JOURNEYS = Object.freeze({
  delivery: Object.freeze({ received: 0, preparing: 30, delivering: 90, completed: 180 }),
  pickup: Object.freeze({ received: 0, preparing: 30, ready: 90, completed: 180 }),
});

export function orderProgress({ createdAt, fulfilment }, now, cancelledAt = null) {
  const start = Date.parse(createdAt);
  const stages = Object.entries(JOURNEYS[fulfilment.method]).map(([status, seconds]) => ({
    status,
    at: new Date(start + seconds * SECOND).toISOString(),
  }));
  if (cancelledAt)
    return {
      status: 'cancelled',
      cancellable: false,
      stages: [stages[0], { status: 'cancelled', at: cancelledAt }],
    };
  const reached = stages.filter((stage) => Date.parse(stage.at) <= now.getTime());
  const { status } = reached.at(-1) ?? stages[0];
  return { status, cancellable: status === 'received', stages };
}
