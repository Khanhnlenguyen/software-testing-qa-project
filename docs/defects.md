# Hồ sơ lỗi

## Mộc Coffee House

Các lỗi BUG-02 đến BUG-08 được tái hiện trên phiên bản 1.0 và đã sửa ở phiên bản 2.0. Bộ 70 ca của phiên bản 1.0 không phát hiện lỗi nào trong số này. BUG-09 nằm trong chính bộ test của phiên bản 2.0. Ba lỗi BUG-10 đến BUG-12 đã có mặt trên phiên bản 3.0 và được sửa ở phiên bản 4.0.

Bảng dưới cũng có ở dạng dữ liệu trong [defects.json](defects.json). Lệnh `npm run quality` báo lỗi nếu một ca chặn không còn tồn tại.

| Mã | Mức độ | Hiện tượng | Ca chặn |
|---|---|---|---|
| BUG-01 | Trung bình | Thẻ kết quả trên Lab hiện `undefined / undefined` | `BN29` |
| BUG-02 | Nghiêm trọng | `GET //` làm máy chủ dừng hẳn | `AP11` |
| BUG-03 | Cao | Tách dòng để mua quá 10 ly cùng tùy chọn | `UN06`, `AP03` |
| BUG-04 | Trung bình | Họ tên là đối tượng JSON vẫn tạo được đơn | `UN21`, `AP02` |
| BUG-05 | Trung bình | Dòng món thứ 51 làm giỏ ngừng cập nhật | `UN10` |
| BUG-06 | Trung bình | Chữ thiếu tương phản, nhãn và vai trò sai | `AX01` – `AX10` |
| BUG-07 | Thấp | Thiếu tiêu đề bảo mật, nhận sai phương thức và Content-Type | `AP13`, `AP14`, `AP17` |
| BUG-08 | Thấp | `/api/load` đọc nội dung không giới hạn | `AP22` |
| BUG-09 | Trung bình | Ca C# `SY03` luôn đạt mà không kiểm tra gì | `SY03` |
| BUG-10 | Trung bình | Trang Săn lỗi và Chất lượng xô lệch khi dữ liệu về | `PF03` |
| BUG-11 | Thấp | Lệnh `npm run load` không khởi động được | `AP42` |
| BUG-12 | Trung bình | Lượt đo tải mới bị báo lỗi khi bắt đầu ngay sau lượt trước | `AP43` |

### BUG-01. Lab hiển thị `undefined / undefined`

- **Nguyên nhân:** API đọc mọi tệp bắt đầu bằng `load-`, gồm cả tệp tổng hợp `load-series.json` có cấu trúc khác.
- **Cách sửa:** Chỉ nhận tệp theo mẫu `load-<1|10|30>-<thời điểm>.json`. Lỗi được phát hiện và sửa ngay trong phiên bản 1.0.
- **Bằng chứng:** [trước](../moc-coffee-house/evidence/2026-10-30/20-lab-defect.jpg) và [sau khi sửa](../moc-coffee-house/evidence/2026-10-30/21-lab-fixed.jpg).

### BUG-02. Một yêu cầu làm sập máy chủ

- **Tái hiện:** Gửi `GET // HTTP/1.1` tới cổng của máy chủ.
- **Nguyên nhân:** `new URL('//', 'http://127.0.0.1')` ném `ERR_INVALID_URL` trong hàm xử lý bất đồng bộ. Không nơi nào bắt lỗi nên Node.js kết thúc tiến trình. Mọi đơn trong bộ nhớ mất theo.
- **Cách sửa:** Đường dẫn sai trả về 400. Toàn bộ hàm xử lý nằm trong một khối bắt lỗi, lỗi lạ trả về 500 và được ghi log.

### BUG-03. Vượt giới hạn 10 ly bằng cách tách dòng

- **Tái hiện:** Gửi đơn có 2 dòng giống hệt nhau, mỗi dòng 10 ly. Máy chủ trả 201 với 20 ly.
- **Nguyên nhân:** Giới hạn chỉ được kiểm tra trên từng dòng, không cộng dồn theo tùy chọn.
- **Cách sửa:** `calculateCartTotals` cộng số lượng theo khóa tùy chọn trước khi tính tiền.

### BUG-04. Họ tên `[object Object]`

- **Tái hiện:** Gửi `"name": {"first": "An"}`. Máy chủ trả 201.
- **Nguyên nhân:** `String(value)` biến đối tượng thành chuỗi 15 ký tự, vừa đủ điều kiện độ dài.
- **Cách sửa:** Chỉ nhận giá trị kiểu chuỗi.

### BUG-05. Giỏ ngừng cập nhật ở dòng thứ 51

- **Tái hiện:** Giỏ có 50 tùy chọn khác nhau, thêm một món mới. Giỏ đã lưu 51 dòng, trang báo lỗi JavaScript và số lượng không đổi.
- **Nguyên nhân:** Món được thêm vào giỏ trước, giới hạn được kiểm tra sau.
- **Cách sửa:** Việc thêm món dùng chung hàm `mergeOrderItems`, vốn kiểm tra trước khi thay đổi giỏ.

### BUG-06. Khả năng tiếp cận

- **Hiện tượng:** 14 kiểu chữ có độ tương phản dưới 4,5:1. Thấp nhất là 1,74:1 trên Lab. Logo, nút giỏ hàng và nút bỏ món có nhãn không chứa chữ nhìn thấy. Biểu đồ dùng `aria-label` trên phần tử không có vai trò. Bảng cuộn không nhận tiêu điểm bàn phím.
- **Cách sửa:** Đổi màu chữ để đạt ít nhất 4,5:1, sửa nhãn và vai trò.

### BUG-07. Tiêu đề và mã trạng thái HTTP

- **Hiện tượng:** Không có `Content-Security-Policy` và `X-Content-Type-Options`. `POST /` trả 200, `GET /api/orders` trả 404, nội dung `text/plain` vẫn được nhận.
- **Cách sửa:** Thêm tiêu đề bảo mật cho mọi phản hồi. Trả 405 kèm `Allow` và 415 đúng trường hợp.

### BUG-08. Nội dung không giới hạn

- **Tái hiện:** Gửi 5 MB tới `POST /api/load`. Máy chủ đọc hết rồi mới từ chối.
- **Cách sửa:** Dừng đọc khi vượt 1.000 byte và trả 413. Kho khóa chống trùng cũng được giới hạn 1.000 khóa.

### BUG-09. Một ca kiểm thử luôn đạt

- **Hiện tượng:** Ca `SY03` báo đạt trong phiên bản 2.0 nhưng không hề so kết quả với đặc tả.
- **Nguyên nhân:** Phần mô tả kỹ thuật có dấu phẩy, `Ví dụ trong đề bài, độ dài lẻ`. Bộ đọc CSV tách thành hai cột, cột mã lỗi nhận nhầm một đoạn chữ. Ca bị coi là "lỗi đã biết", mà ca loại này đạt khi kết quả khác mong đợi.
- **Cách phát hiện:** Chạy cùng dữ liệu trên bản thư viện viết lại. Bản đúng đặc tả mà vẫn trượt `SY03` thì dữ liệu của ca đó sai.
- **Cách sửa:** Sửa dòng dữ liệu và cho bộ đọc CSV từ chối mọi dòng thừa cột hoặc có mã lỗi không theo mẫu `LIB-xx`.

### BUG-10. Trang xô lệch khi dữ liệu về

- **Hiện tượng:** Trên bản 3.0 đang chạy công khai, Lighthouse đo độ xô lệch bố cục (CLS) 0,90 ở trang Săn lỗi và 0,40 đến 0,54 ở trang Chất lượng, trong khi ngưỡng tốt là 0,1. Người đọc thấy nội dung nhảy xuống đúng lúc định bấm.
- **Nguyên nhân:** Khung trống hiện ra trước, rồi bị phần dữ liệu tải sau ở phía trên đẩy xuống. Ca `PF01` đã đo chỉ số này nhưng chỉ trên trang chủ.
- **Cách sửa:** Phần nội dung do JavaScript vẽ chỉ hiện khi đã đủ. Ca `PF03` đo cả bốn trang của phòng kiểm thử.

### BUG-11. Lệnh đo tải không khởi động được

- **Tái hiện:** Chạy `npm run load` trên phiên bản 3.0. Node.js báo `ERR_MODULE_NOT_FOUND`.
- **Nguyên nhân:** Thư mục `src/load` được đổi tên thành `src/lab` khi tách mã, còn kịch bản đo tải vẫn trỏ tới tên cũ. Không ca nào chạy kịch bản này.
- **Cách sửa:** Sửa đường dẫn. Ca `AP42` chạy trọn kịch bản với 5 yêu cầu mỗi lượt.

### BUG-12. Lượt đo tải bị lượt trước làm hỏng

- **Hiện tượng:** Bắt đầu lượt mới ngay khi lượt trước báo xong thì lượt mới chuyển sang trạng thái lỗi dù vẫn đang chạy. Lỗi lộ ra khi `AP42` chạy kèm công cụ đo độ phủ, vì tiến trình con lúc đó thoát chậm hơn.
- **Nguyên nhân:** Tiến trình con gửi kết quả trước, thoát sau. Sự kiện thoát tới muộn được gán nhầm cho lượt đang chạy.
- **Cách sửa:** Mỗi lượt chỉ xử lý sự kiện thoát của chính nó. `AP43` bắt đầu ba lượt nối nhau không nghỉ nên tái hiện được lỗi ở mọi lần chạy.

## Thư viện MethodLibrary

Thư viện do học phần cung cấp để thực hành, không có mã nguồn. Bản gốc được giữ nguyên, mỗi ca phát hiện lỗi được gắn mã trong tệp CSV. Bản viết lại trong [`MethodLibrary.Corrected`](../unit-tests/MethodLibrary.Corrected/CorrectedLibrary.cs) sửa cả 11 lỗi và đúng với mọi ca.

| Mã | Hàm | Theo đặc tả | Thực tế |
|---|---|---|---|
| LIB-01 | `IsLeapYear` | 1900 không phải năm nhuận | Trả về `True` cho mọi năm chia hết cho 100 |
| LIB-02 | `IsLeapYear` | Năm trước 1582 ném ngoại lệ | Vẫn trả kết quả |
| LIB-03 | `BinToDec` | `null`, chuỗi rỗng và `-1` ném `FormatException` | `null` trả về 0, hai trường hợp kia ném ngoại lệ loại khác |
| LIB-04 | `Triangle` | Cạnh bằng 0 hoặc âm trả về chuỗi rỗng | `(0, 0, 0)` là `Equilateral`, `(0, 1, 1)` là `Isosceles` |
| LIB-05 | `SolveQuadratic` | `x² + 2x + 1` có nghiệm kép -1 | Trả về nghiệm kép -2 |
| LIB-06 | `SolveQuadratic` | `(1, 50000, 0)` có 2 nghiệm | Báo vô nghiệm do `b * b` tràn kiểu `int` |
| LIB-07 | `TinhTienDien` | Chỉ số không hợp lệ trả về -1 | Trả về một số tiền, có thể âm |
| LIB-08 | `Sum` | `k` nhỏ nhất với `s0 = 2` là 2 | Trả về 3, luôn lớn hơn 1 đơn vị; `s` đúng |
| LIB-09 | `HuyChuoi` | Xóa từ vị trí `p`, tính từ 0 | Xóa từ `p - 1`; ném ngoại lệ khi `p = 0`, `n = 0` hoặc giá trị âm |
| LIB-10 | `ThayThe` | Thay được `s2` ở mọi vị trí | Trả về chuỗi rỗng khi `s2` ở đầu, rỗng hoặc không xuất hiện |
| LIB-11 | `Largest` | Trả về phần tử lớn nhất | Luôn trả về 2147483647 |

`primeCheck`, `IsSymmetry`, `QuickSort` và `Max` đúng với mọi ca đã thử.
