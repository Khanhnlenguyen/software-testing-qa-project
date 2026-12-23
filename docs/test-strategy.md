# Chiến lược kiểm thử

## Mục tiêu

Bộ kiểm thử trả lời một câu hỏi: sau mỗi thay đổi, khách có còn đặt đúng món, trả đúng tiền và nhận đúng một đơn hay không. Tốc độ phản hồi cũng quan trọng, vì bộ test chạy chậm sẽ ít được chạy.

## Phân bổ theo tầng

| Tầng | Công cụ | Kiểm tra | Không kiểm tra |
|---|---|---|---|
| Unit | `node:test`, fast-check | Giá, ưu đãi, giới hạn, xác thực, tìm kiếm | HTTP, giao diện |
| API | `node:test`, Ajv | Mã trạng thái, chống trùng, độ bền, bảo mật, hợp đồng OpenAPI | Bố cục |
| E2E | Playwright, axe-core | Luồng đặt món, lỗi mạng, tiếp cận, khổ màn hình | Mọi tổ hợp giá, đã có ở tầng unit |
| Tải | Bộ phát tải tự viết | P95 và thông lượng ở mức 1, 10, 30 luồng | Hành vi người dùng thật |

Quy tắc giá được kiểm tra kỹ ở tầng unit vì đây là nơi chạy nhanh nhất. Tầng E2E chỉ giữ những gì cần trình duyệt thật.

## Kỹ thuật thiết kế ca

| Kỹ thuật | Áp dụng |
|---|---|
| Phân vùng tương đương | Size, độ ngọt, lượng đá, mã ưu đãi, cách nhận món |
| Phân tích giá trị biên | Số lượng 0, 1, 10, 11; tên 1, 2, 80, 81 ký tự; địa chỉ 9, 10, 250, 251 ký tự; khóa 7, 8, 100, 101 ký tự |
| Bảng quyết định | Giao hàng hoặc nhận tại quầy, kết hợp mã ưu đãi và ngưỡng 200.000 đồng |
| Chuyển trạng thái | Giỏ, đặt món, mất phản hồi, gửi lại, thành công |
| Kiểm thử theo tính chất | 5 tính chất, mỗi tính chất thử trên 500 giỏ hàng ngẫu nhiên |
| Kiểm thử hợp đồng | Mọi mã trạng thái khai báo cho `POST /api/orders` đều phải có ca |
| Tiêm lỗi | Ngắt kết nối sau khi máy chủ đã tạo đơn, trả 503, hỏng `localStorage` |
| Kiểm thử đột biến | Stryker sửa sai mã nghiệp vụ để đo khả năng bắt lỗi của bộ test |

## Điều kiện đạt

CI chặn thay đổi khi có một trong các điều kiện sau:

- Có ca unit, API, E2E hoặc C# không đạt
- ESLint hoặc Prettier báo lỗi
- Độ phủ dòng, nhánh hoặc hàm của `src/` dưới 95%

Hai phép đo sau chạy khi cần vì tốn thời gian hoặc phụ thuộc máy:

- `npm run test:mutation` yêu cầu điểm từ 85% trở lên
- `npm run load` yêu cầu không có yêu cầu lỗi và P95 không quá 1.000 ms

## Kết quả đo ngày 23/12/2026

| Chỉ số | Giá trị |
|---|---|
| Ca kiểm thử web | 168, gồm 88 unit, 49 API và 31 E2E |
| Lượt chạy E2E | 93, vì mỗi ca chạy trên 3 cấu hình |
| Độ phủ dòng, nhánh, hàm | 99,6%, 97,3%, 100% |
| Điểm đột biến | 98,2% (336/342) |
| Test C# | 139 |

6 đột biến còn sống đều tương đương với mã gốc. Ví dụ, đổi giá trị mặc định `{ method: 'delivery' }` thành `{}` không thay đổi kết quả, vì `normalizeFulfilment` tự coi giá trị thiếu là giao hàng.

## Quy ước viết ca

- Tiêu đề theo mẫu `ID [RQxx] Mô tả`. Script `npm run docs:catalog` đọc tiêu đề để sinh [ma trận truy vết](traceability.md) và báo lỗi nếu trùng mã hoặc thiếu yêu cầu.
- Mỗi bộ API khởi động máy chủ riêng trên cổng trống, nên các ca không phụ thuộc nhau.
- Chỉ dùng dữ liệu tổng hợp. Không dùng tên, số điện thoại hoặc địa chỉ của người thật.
- Mỗi lỗi được sửa phải có ít nhất một ca chặn, ghi trong [hồ sơ lỗi](defects.md).

## Giới hạn

- E2E chạy trên Chromium. Firefox, Safari và điện thoại thật chưa được kiểm tra.
- axe-core chỉ phát hiện một phần vấn đề tiếp cận. Trình đọc màn hình cần được thử bằng tay.
- Kết quả tải đo một tác vụ CPU trên máy cục bộ, không đại diện cho lượng khách thật.
