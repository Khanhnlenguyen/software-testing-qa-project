# Kiến trúc

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/moc-architecture-dark.svg">
  <img src="images/moc-architecture.svg" alt="Trình duyệt và máy chủ Node.js cùng dùng các quy tắc trong src/domain" width="100%">
</picture>

## Các quyết định chính

| Quyết định | Lý do | Đánh đổi |
|---|---|---|
| Quy tắc nghiệp vụ là hàm thuần trong `src/domain` | Trình duyệt và máy chủ dùng cùng một công thức; kiểm thử không cần HTTP | Trình duyệt tải thêm 3 tệp nhỏ |
| Máy chủ luôn tính lại giá | Số tiền do trình duyệt gửi lên không đáng tin | Tính toán hai lần |
| Bắt buộc `Idempotency-Key` khi tạo đơn | Mất phản hồi rồi gửi lại không tạo đơn thứ hai | Khách gọi API phải tự sinh khóa |
| `createApp()` không tự mở cổng | Mỗi bộ kiểm thử có máy chủ riêng, chạy song song được | Cần tệp `server.mjs` để khởi động |
| Tệp tĩnh theo danh sách cho phép | Không có đường dẫn nào chạm tới tệp ngoài danh sách | Thêm trang mới phải khai báo |
| Bộ phát tải chạy ở tiến trình con | Việc đo không chiếm luồng của máy chủ | Kết quả vẫn chịu ảnh hưởng vì chung một máy |
| Không dùng thư viện khi vận hành | Chạy được ngay sau khi tải mã nguồn | Tự viết phần định tuyến và phục vụ tệp |

## Luồng tạo đơn

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/moc-order-sequence-dark.svg">
  <img src="images/moc-order-sequence.svg" alt="Mất phản hồi 201, khách gửi lại cùng Idempotency-Key và nhận đúng đơn đã tạo" width="100%">
</picture>

Đặc tả đầy đủ của API nằm trong [openapi.yaml](openapi.yaml).
