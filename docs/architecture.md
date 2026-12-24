# Kiến trúc

## Tổng quan

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/moc-architecture-dark.svg">
  <img src="images/moc-architecture.svg" alt="Máy chủ cục bộ và hàm Netlify cùng gọi một API, một dịch vụ đơn hàng và các quy tắc trong src/domain" width="100%">
</picture>

API được viết theo chuẩn web: nhận `Request`, trả `Response`. Máy chủ Node.js và hàm Netlify chỉ là hai lớp vỏ mỏng quanh cùng một hàm, nên bản chạy trên máy và bản công khai không thể có hai cách tính tiền. Ca `CL06` gửi cùng 11 yêu cầu tới cả hai và so từng phản hồi.

## Các quyết định chính

| Quyết định | Lý do | Đánh đổi |
|---|---|---|
| Quy tắc nghiệp vụ là hàm thuần trong `src/domain` | Trình duyệt, máy chủ và trò chơi dùng cùng công thức; kiểm thử không cần HTTP | Trình duyệt tải thêm vài tệp nhỏ |
| Máy chủ luôn tính lại giá | Số tiền do trình duyệt gửi lên không đáng tin | Tính toán hai lần |
| Mã đơn suy ra từ `Idempotency-Key` bằng SHA-256 | Gửi lại cùng khóa luôn trỏ về đúng một đơn mà không cần bộ đếm chung giữa các máy chủ | Mã dài 10 ký tự thay vì số thứ tự |
| Trạng thái đơn suy ra từ thời điểm đặt | Không cần tiến trình nền cập nhật, không có trạng thái để lệch | Chỉ hợp với đơn mô phỏng |
| Đơn và lệnh hủy là hai bản ghi chỉ tạo một lần | Netlify Blobs không có giao dịch; cách này tránh hai yêu cầu ghi đè nhau | Mỗi lần tra đơn đọc hai khóa |
| Không lưu tên, điện thoại, địa chỉ, ghi chú | Web công khai không cần giữ dữ liệu cá nhân; chỉ lưu dấu vân tay SHA-256 để chống trùng | Không tra được đơn theo số điện thoại |
| Tuyến đo tải chỉ có ở máy cục bộ | Mở ra Internet thì ai cũng ép được máy chủ làm việc nặng | Lab công khai chỉ xem lại số liệu đã đo |
| Ly nước 3D tách làm hai phần: hình học và vật lý ở `src/domain/brew`, phần vẽ ở `public/js` | Mực nước và chuyển động của đá kiểm thử được bằng số, không cần nhìn ảnh | Thêm một lớp chuyển dữ liệu sang bộ vẽ |
| Vẽ bằng WebGL viết tay, không dùng thư viện 3D | Trang chủ không phải tải thêm hàng trăm KB | Tự viết phần dò tia và khúc xạ |
| Ly nước vẽ trong Web Worker bằng `OffscreenCanvas` | Dò tia trên máy không có bộ xử lý đồ họa tốn hàng trăm mili giây mỗi khung; để ở luồng chính thì cả trang đứng theo | Phải giữ đường vẽ trên luồng chính cho trình duyệt cũ |
| Phòng đột biến chạy tệp đã cấy sẵn thay vì sửa mã rồi `eval` | Giữ được chính sách bảo mật nội dung, không phải cho phép mã nội tuyến | Phải dựng lại tệp khi mã đổi, CI kiểm tra việc này |
| Phòng mất mạng nạp chính `order-service.mjs` | Kết quả mô phỏng là hành vi thật của máy chủ, không phải bản chép lại | Mã phía máy chủ phải chạy được trong trình duyệt |
| Khung giờ ưu đãi tính theo giờ Việt Nam | Máy chủ đám mây chạy giờ UTC | Phải tự đổi múi giờ, có ca riêng cho việc này |
| Máy chủ cục bộ không dùng thư viện | Chạy được ngay sau khi tải mã nguồn | Tự viết phần định tuyến và phục vụ tệp |

## Vòng đời đơn hàng

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/moc-order-lifecycle-dark.svg">
  <img src="images/moc-order-lifecycle.svg" alt="Đơn đi từ Đã nhận, Đang pha chế, Đang giao tới Hoàn tất trong 180 giây, chỉ hủy được ở bước đầu" width="100%">
</picture>

## Gửi lại đơn khi mất phản hồi

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/moc-order-sequence-dark.svg">
  <img src="images/moc-order-sequence.svg" alt="Mất phản hồi 201, khách gửi lại cùng Idempotency-Key và nhận đúng đơn đã tạo" width="100%">
</picture>

## Phòng đột biến

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/moc-mutation-lab-dark.svg">
  <img src="images/moc-mutation-lab.svg" alt="Stryker cấy đột biến vào mã nguồn, esbuild ghép với unit test, Web Worker chạy trong trình duyệt và so với kết quả trên Node" width="100%">
</picture>

Mỗi đột biến là một công tắc trong mã đã cấy. Lượt chạy đầu trên mã gốc ghi lại ca nào đi qua công tắc nào, nên khi bật một đột biến, worker chỉ chạy những ca liên quan. Hơn 500 đột biến nhờ vậy xong trong vài giây. Đột biến nằm ở phần mã chạy lúc nạp mô-đun cần một worker mới. Đột biến tạo vòng lặp vô hạn bị ngắt sau 5 giây.

## Quy trình tự động

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/moc-ci-dark.svg">
  <img src="images/moc-ci.svg" alt="Mỗi lần đẩy mã, CI chạy lint, unit, API, so khớp tài liệu, E2E trên ba trình duyệt, Docker và unit test C#" width="100%">
</picture>

## Triển khai

```bash
cd moc-coffee-house
npm run build          # dựng dist/ và tệp _headers
npx netlify deploy --prod
npm run smoke -- https://dia-chi-web
```

`npm run build` sinh tiêu đề bảo mật của trang tĩnh từ chính mã máy chủ. `npm run smoke` kiểm tra 9 nhóm chức năng trên bản đang chạy, gồm cả việc 10 yêu cầu đồng thời cùng khóa chỉ tạo một đơn.

Đặc tả đầy đủ của API nằm trong [openapi.yaml](openapi.yaml).
