# Nhật ký thay đổi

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
