# Nhật ký thay đổi

## 26/12/2026

- Vẽ lại toàn bộ biểu đồ của README bằng Matplotlib và seaborn trong một notebook chạy thật, thay cho bộ hình SVG cũ
- Vẽ lại sáu sơ đồ bằng draw.io, kèm tệp nguồn
- CI chạy lại notebook sau mỗi lần đẩy mã
- Toàn bộ website đổi sang cùng kiểu với biểu đồ và sơ đồ: chữ Arial, nền trắng, màu tab10 của Matplotlib, khung kiểu draw.io, có cả giao diện tối
- Biểu đồ ở trang Chất lượng có khung, vạch chia và tên trục; ma trận truy vết và điểm Lighthouse vẽ thành bảng nhiệt
- Bỏ các tệp phông tải kèm nên trang mở nhẹ hơn
- Sửa kết quả tìm kiếm bị đẩy tên món sang phải
- Chụp lại toàn bộ hình website trong README

## 4.0.0 – 24/12/2026

### Thêm

- Quầy pha trên trang chủ: ly nước 3D vẽ bằng WebGL, đổi theo món, cỡ ly, độ ngọt và lượng đá; rót, khuấy và có âm thanh tự tổng hợp. Phần vẽ chạy trong Web Worker
- Phòng đột biến: cấy 506 lỗi vào mã nguồn thật và chạy 150 ca unit test ngay trong trình duyệt, đối chiếu với Stryker
- Phòng mất mạng: sơ đồ gói tin, so sánh có và không có khóa chống trùng, mô phỏng 1.000 khách và đối chiếu lý thuyết
- Lỗi của ngày trong trò Săn lỗi, kèm chuỗi ngày và kết quả để chia sẻ
- Giao diện tối cho cửa hàng và các phòng kiểm thử
- Món gợi ý theo buổi trong ngày, nhắc đúng khung giờ của mã `CHIEU20`
- Trang Chất lượng: đo máy chủ ngay lúc xem và điểm Lighthouse của từng trang
- Kiểm thử dựa trên mô hình, kiểm thử thống kê, kiểm tra màu của ly nước đã vẽ

### Thay đổi

- Bộ kiểm thử web tăng từ 329 lên 441 ca, phủ 21 yêu cầu
- Trang chủ, trang điều hướng và toàn bộ màu sắc được làm lại theo một bộ biến chung
- Ảnh món nở ra thành trang chi tiết, món vừa thêm bay vào giỏ; người bật giảm chuyển động không thấy các hiệu ứng này
- Đo tải được chạy lại trên phiên bản 4.0
- README có thêm 13 biểu đồ sinh từ số liệu và từ chính mã nguồn, mỗi hình một bản sáng và một bản tối; CI báo lỗi khi hình cũ hơn số liệu
- Báo cáo Chrome DevTools có thêm phụ lục C, slide có thêm hai trang về phiên bản 4.0

### Sửa

- BUG-10: trang Săn lỗi và Chất lượng xô lệch mạnh khi dữ liệu về
- BUG-11: lệnh `npm run load` không khởi động được từ phiên bản 3.0
- BUG-12: lượt đo tải mới bị báo lỗi khi bắt đầu ngay sau lượt trước

## 3.0.0 – 24/12/2026

### Thêm

- Web công khai tại https://moc-coffee-house-qa.netlify.app, chạy trên Netlify Functions và Netlify Blobs
- Theo dõi đơn bằng mã, trạng thái tự chuyển và hủy đơn trong 30 giây đầu
- Mã `CHIEU20` theo khung giờ và `FREESHIP` theo giá trị đơn; giỏ hàng gợi ý mã tiết kiệm nhất
- Cài được như ứng dụng, xem thực đơn và giỏ hàng khi mất mạng
- Trò chơi Săn lỗi với 10 màn, 33 biến thể lỗi và hai chế độ chơi
- Trang Chất lượng vẽ từ số liệu đo thật, kèm tra cứu từng ca kiểm thử
- Bản viết lại đúng đặc tả của thư viện C#, chạy cùng bộ dữ liệu với bản gốc
- E2E trên Firefox và WebKit, kiểm tra nhanh sau triển khai, kiểm tra ảnh Docker trong CI

### Thay đổi

- Bộ kiểm thử web tăng từ 168 lên 329 ca, phủ 17 yêu cầu
- API viết theo chuẩn `Request → Response`, dùng chung cho máy chủ Node.js và đám mây
- Mã đơn suy ra từ khóa giao dịch thay cho số thứ tự; máy chủ không lưu thông tin cá nhân
- Trang chủ nhẹ hơn 48%, từ 1.533 xuống 800 KB khi chưa nén, nhờ phông WOFF2 và ảnh đúng kích cỡ
- Giao diện cửa hàng tách từ một tệp 597 dòng thành các mô-đun nhỏ

### Sửa

- BUG-09: một ca C# luôn đạt mà không kiểm tra gì
- Trang lạ trả về trang hướng dẫn thay vì JSON

## 2.0.0 – 23/12/2026

### Thêm

- 168 ca kiểm thử web tự động ở ba tầng unit, API và E2E, phủ 12 yêu cầu
- Kiểm thử theo tính chất, hợp đồng OpenAPI, tiếp cận WCAG 2.2 AA và kiểm thử đột biến
- Bộ unit test C# trên .NET 8 với 139 test, chạy được trên Windows và Linux
- GitHub Actions, Dockerfile, đặc tả OpenAPI và ma trận truy vết sinh tự động

### Thay đổi

- Tách máy chủ thành các mô-đun; quy tắc nghiệp vụ dùng chung cho trình duyệt và máy chủ
- Báo cáo và slide được biên tập thành phiên bản cá nhân, thêm phụ lục về đợt nâng cấp

### Sửa

- 7 lỗi của phiên bản 1.0, xem [hồ sơ lỗi](docs/defects.md)

## 1.0.0 – 31/10/2026

- Website Mộc Coffee House và DevTools Lab
- 70 ca logic và HTTP, 6 ca giao diện thủ công, 9 lượt đo tải
