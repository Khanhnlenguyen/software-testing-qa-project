# Chiến lược kiểm thử

## Mục tiêu

Bộ kiểm thử trả lời một câu hỏi: sau mỗi thay đổi, khách có còn đặt đúng món, trả đúng tiền và nhận đúng một đơn hay không. Tốc độ phản hồi cũng quan trọng, vì bộ test chạy chậm sẽ ít được chạy.

## Phân bổ theo tầng

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/charts/thap-kiem-thu-dark.svg">
  <img src="images/charts/thap-kiem-thu.svg" alt="Tháp kiểm thử: số ca E2E, API và unit" width="100%">
</picture>

| Tầng | Công cụ | Kiểm tra | Không kiểm tra |
|---|---|---|---|
| Unit | `node:test`, fast-check | Giá, ưu đãi, trạng thái đơn, kho đơn, xác thực, luật trò chơi, vật lý ly nước, mô phỏng mạng | HTTP, giao diện |
| API | `node:test`, Ajv | Mã trạng thái, chống trùng, độ bền, bảo mật, hợp đồng OpenAPI, bản đám mây, mô hình trạng thái, tệp của phòng đột biến | Bố cục |
| E2E | Playwright, axe-core | Luồng đặt món, quầy pha, các phòng kiểm thử, lỗi mạng, ngoại tuyến, sáng tối, tiếp cận, khổ màn hình | Mọi tổ hợp giá, đã có ở tầng unit |
| Tải | Bộ phát tải tự viết | P95 và thông lượng ở mức 1, 10, 30 luồng | Hành vi người dùng thật |
| Sau triển khai | `npm run smoke` | 9 nhóm chức năng trên web công khai | Chi tiết đã có ở các tầng trên |

Quy tắc giá được kiểm tra kỹ ở tầng unit vì đây là nơi chạy nhanh nhất. Tầng E2E chỉ giữ những gì cần trình duyệt thật.

## Cấu hình E2E

| Cấu hình | Nhân trình duyệt | Phạm vi |
|---|---|---|
| `desktop`, `pixel-7`, `mobile-320` | Chromium | Mọi luồng, tiếp cận và bố cục |
| `firefox`, `webkit` | Firefox, WebKit | Đặt món, quầy pha, theo dõi đơn, trò chơi, phòng đột biến, phòng mất mạng |
| `offline` | Chromium | Service worker thật, mất mạng, ngân sách dung lượng |

Service worker bị tắt ở mọi cấu hình trừ `offline`, vì khi bật nó sẽ che mất các yêu cầu mà ca kiểm thử cần chặn để giả lập lỗi.

Mọi cấu hình bật chế độ giảm chuyển động để kết quả ổn định. Riêng `motion.spec.mjs` bật lại hiệu ứng để kiểm tra chính các hiệu ứng đó.

## Kỹ thuật thiết kế ca

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/charts/gia-tri-bien-dark.svg">
  <img src="images/charts/gia-tri-bien.svg" alt="Bảy quy tắc với các giá trị ngay hai bên ranh giới và kết quả nhận hoặc từ chối" width="100%">
</picture>

| Kỹ thuật | Áp dụng |
|---|---|
| Phân vùng tương đương | Size, độ ngọt, lượng đá, nhóm món, cách nhận món, mã đơn gõ tay |
| Phân tích giá trị biên | Số lượng 0, 1, 10, 11; giờ 13:59:59.999, 14:00, 16:59:59.999, 17:00; giây 29,999 và 30 của vòng đời đơn; tiền hàng 79.000 và 80.000 đồng |
| Bảng quyết định | Mã ưu đãi × hình thức nhận × giờ × giỏ hàng, 2.544 tổ hợp so với cách tính độc lập |
| Chuyển trạng thái | Đã nhận, đang pha, đang giao, hoàn tất, đã hủy; hủy đúng lúc và hủy muộn |
| Kiểm thử theo tính chất | Giỏ hàng, hình học ly nước, đá không xuyên thành ly, đường truyền rớt gói, phân vị |
| Kiểm thử dựa trên mô hình | Chuỗi đặt, gửi lại, hủy, tra cứu và chờ được sinh ngẫu nhiên, so máy chủ thật với mô hình rút gọn |
| Kiểm thử thống kê | 20.000 khách mô phỏng không được lệch công thức xác suất quá 4 độ lệch chuẩn |
| Kiểm thử hợp đồng | Mọi mã trạng thái khai báo cho các tuyến đơn hàng đều phải có ca |
| Kiểm thử so sánh | Máy chủ cục bộ với bản đám mây; kho bộ nhớ với kho Blobs; thư viện C# gốc với bản viết lại; hàm `assert` tự viết với bản của Node; phòng đột biến với Stryker |
| Tiêm lỗi | Ngắt kết nối sau khi máy chủ đã tạo đơn, trả 503, mất mạng, hỏng `localStorage`, khách ngắt giữa chừng |
| Kiểm thử đột biến | Stryker sửa sai mã nghiệp vụ để đo khả năng bắt lỗi của bộ test |

## Điều kiện đạt

CI chặn thay đổi khi có một trong các điều kiện sau:

- Có ca unit, API, E2E hoặc C# không đạt
- ESLint hoặc Prettier báo lỗi
- Độ phủ dòng, nhánh hoặc hàm của `src/` dưới 95%
- Số liệu trên trang Chất lượng lệch với danh mục ca hoặc hồ sơ lỗi
- Dữ liệu của Phòng đột biến cũ hơn mã nguồn hoặc bộ kiểm thử
- Biểu đồ trong README khác số liệu đo
- Ảnh Docker không dựng được hoặc không qua kiểm tra nhanh

Hai phép đo sau chạy khi cần vì tốn thời gian hoặc phụ thuộc máy:

- `npm run test:mutation` yêu cầu điểm từ 85% trở lên
- `npm run load` yêu cầu không có yêu cầu lỗi và P95 không quá 1.000 ms

## Kết quả đo ngày 24/12/2026

| Chỉ số | Giá trị |
|---|---|
| Ca kiểm thử web | 441, gồm 258 unit, 82 API và 101 E2E |
| Lượt chạy E2E | 379 trên 6 cấu hình |
| Độ phủ dòng, nhánh, hàm | 99,7%, 98,9%, 99,4% |
| Điểm đột biến | 99,5% (1091/1096) |
| Test C# | 278, gồm 139 trên mỗi bản thư viện |

Lần chạy đầu cho phiên bản 3.0 đạt 94,5%, với 43 đột biến sống sót. Một ví dụ: bỏ điều kiện mã đơn phải bắt đầu bằng `MOC` mà không ca nào báo lỗi. Ở phiên bản 4.0, đột biến lại chỉ ra phần chọn Lỗi của ngày chưa được kiểm tra đủ, nên ca `BH41` khóa kết quả của 30 ngày liền.

Hiện còn 5 đột biến sống sót và cả 5 đều tương đương với mã gốc. Chẳng hạn, đổi giá trị mặc định `{ method: 'delivery' }` thành `{}` không thay đổi kết quả, vì `normalizeFulfilment` tự coi giá trị thiếu là giao hàng.

## Quy ước viết ca

- Tiêu đề theo mẫu `ID [RQxx] Mô tả`. Script `npm run docs:catalog` đọc tiêu đề để sinh [ma trận truy vết](traceability.md) và báo lỗi nếu trùng mã hoặc thiếu yêu cầu.
- Mỗi bộ API khởi động máy chủ riêng trên cổng trống, nên các ca không phụ thuộc nhau.
- Thời gian được truyền vào từ ngoài. Không ca nào phải chờ 30 giây thật để đơn đổi trạng thái.
- Chỉ dùng dữ liệu tổng hợp. Không dùng tên, số điện thoại hoặc địa chỉ của người thật.
- Mỗi lỗi được sửa phải có ít nhất một ca chặn, ghi trong [hồ sơ lỗi](defects.md) và [defects.json](defects.json).

## Khi số ca thay đổi

```bash
npm run mutation-lab && npm run test:coverage && npm run docs:catalog && npm run test:mutation && npm run quality && npm run readme:charts
```

## Giới hạn

- WebKit của Playwright gần với Safari nhưng không phải Safari. Điện thoại thật chưa được kiểm tra.
- axe-core chỉ phát hiện một phần vấn đề tiếp cận. Trình đọc màn hình cần được thử bằng tay.
- Kết quả tải đo một tác vụ CPU trên máy cục bộ, không đại diện cho lượng khách thật.
