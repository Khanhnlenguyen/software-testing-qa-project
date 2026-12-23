# Ma trận truy vết yêu cầu

> Tệp này do `npm run docs:catalog` sinh ra từ kết quả chạy thật. Không sửa tay.

Tổng cộng **168 ca** phủ **12 yêu cầu**. Danh sách chi tiết nằm trong [test-catalog.csv](test-catalog.csv).

| Yêu cầu | Nội dung | Unit | API | E2E | Tổng |
| --- | --- | :---: | :---: | :---: | :---: |
| RQ01 | Danh mục 6 món, tìm kiếm không dấu, lọc, sắp xếp và tài nguyên tải đúng | 6 | 7 | 2 | 15 |
| RQ02 | Giá theo size, tùy chọn hợp lệ, mỗi tùy chọn 1–10 ly, tối đa 50 dòng | 20 | 1 | 2 | 23 |
| RQ03 | MOC10 giảm 10% tối đa 30.000 đồng; phí giao 15.000 đồng, miễn từ 200.000 đồng | 18 | – | 4 | 22 |
| RQ04 | Xác thực thông tin khách và nội dung JSON | 22 | 8 | 1 | 31 |
| RQ05 | Tạo đơn, chống tạo trùng, giao hàng hoặc nhận tại quầy | 10 | 12 | 3 | 25 |
| RQ06 | Lịch sử đơn, đặt lại và khôi phục giỏ từ trình duyệt | 11 | – | 3 | 14 |
| RQ07 | Thực nghiệm tải ở mức 1, 10, 30 luồng và lưu kết quả đúng cấu trúc | – | 4 | – | 4 |
| RQ08 | Máy chủ không sập trước yêu cầu sai và trả mã trạng thái đúng nghĩa | 1 | 8 | 2 | 11 |
| RQ09 | Phản hồi API khớp đặc tả OpenAPI | – | 6 | – | 6 |
| RQ10 | Bảo mật cơ bản: tiêu đề HTTP, chống chèn mã, không lộ tệp và thông tin cá nhân | – | 3 | 1 | 4 |
| RQ11 | Khả năng tiếp cận theo WCAG 2.2 mức AA và dùng được bằng bàn phím | – | – | 10 | 10 |
| RQ12 | Bố cục dùng được từ 320 px đến màn hình máy tính | – | – | 3 | 3 |
| **Tổng** |  | **88** | **49** | **31** | **168** |

## Ca kiểm thử theo yêu cầu

### RQ01. Danh mục 6 món, tìm kiếm không dấu, lọc, sắp xếp và tài nguyên tải đúng

- `AP09` API: HEAD trả tiêu đề mà không có nội dung
- `AP10` API: Trình duyệt xin favicon không gây lỗi 404
- `API01` API: Trang chủ được phục vụ
- `API02` API: Danh mục có 6 sản phẩm
- `API03` API: Mọi ảnh trong danh mục tải được
- `API24` API: Trang Lab tách khỏi cửa hàng
- `API25` API: JavaScript và mô-đun đúng kiểu MIME
- `E205` E2E: Tìm không dấu, lọc nhóm và sắp xếp
- `E206` E2E: Món yêu thích còn nguyên sau khi tải lại
- `UN23` Unit: Bỏ dấu tiếng Việt, kể cả chữ đ
- `UN24` Unit: Tìm không dấu và có dấu cho cùng kết quả
- `UN25` Unit: Lọc theo nhóm và món đã lưu
- `UN26` Unit: Sắp xếp theo giá và tên
- `UN27` Unit: Sắp xếp không làm đổi danh mục gốc
- `UN28` Unit: Từ khóa không khớp trả về danh sách rỗng

### RQ02. Giá theo size, tùy chọn hợp lệ, mỗi tùy chọn 1–10 ly, tối đa 50 dòng

- `AP03` API: Tách dòng để mua quá 10 ly cùng tùy chọn bị từ chối
- `API04` Unit: Size M đúng giá niêm yết
- `API05` Unit: Size L cộng 10.000 đồng
- `API06` Unit: Số lượng 10 được chấp nhận
- `API07` Unit: Từ chối số lượng 0
- `API08` Unit: Từ chối số lượng 11
- `API09` Unit: Từ chối số lượng 1.5
- `API10` Unit: Từ chối sản phẩm không tồn tại
- `API11` Unit: Từ chối size, độ ngọt hoặc lượng đá ngoài danh sách
- `BN04` Unit: Từ chối số lượng -1
- `BN05` Unit: Chấp nhận số lượng tại biên 1
- `BN06` Unit: Chấp nhận số lượng tại biên 10
- `BN07` Unit: Ghi chú món 120 ký tự được chấp nhận
- `BN08` Unit: Ghi chú món 121 ký tự hoặc không phải chuỗi bị từ chối
- `E201` E2E: Size L và số lượng cập nhật giá ngay trong hộp chi tiết
- `E202` E2E: Không tăng quá 10 ly cho một tùy chọn
- `PB03` Unit: Thứ tự món không ảnh hưởng tổng tiền
- `UN03` Unit: Mỗi dòng trả đủ tên, đơn giá và thành tiền
- `UN04` Unit: Từ chối số lượng &quot;2&quot;
- `UN05` Unit: Chấp nhận mọi tổ hợp tùy chọn hợp lệ
- `UN06` Unit: Tách một tùy chọn thành nhiều dòng không vượt được giới hạn 10 ly
- `UN07` Unit: Giỏ nhận tối đa 50 dòng
- `UN08` Unit: Khóa dòng món phân biệt từng tùy chọn, bỏ qua số lượng

### RQ03. MOC10 giảm 10% tối đa 30.000 đồng; phí giao 15.000 đồng, miễn từ 200.000 đồng

- `API12` Unit: MOC10 giảm 10% khi dưới trần
- `API13` Unit: MOC10 không vượt trần 30.000 đồng
- `API14` Unit: Từ chối mã ưu đãi sai
- `API15` Unit: Miễn phí giao hàng từ đúng 200.000 đồng
- `API16` Unit: Tính phí giao hàng khi tiền hàng là 195.000 đồng
- `BN09` Unit: Chuẩn hóa mã có khoảng trắng và chữ thường
- `BN10` Unit: Giảm giá chạm đúng trần khi tiền hàng 300.000 đồng
- `BN11` Unit: Ngưỡng miễn phí xét trên tiền hàng trước giảm
- `BN12` Unit: Tiền hàng 190.000 đồng vẫn tính phí
- `E204` E2E: Mã ưu đãi sai được báo mà không đổi tổng tiền
- `EX01` Unit: Nhận tại quầy không tính phí với 1 ly
- `EX02` Unit: Nhận tại quầy kết hợp MOC10
- `EX03` Unit: Giao hàng vẫn tính phí khi dưới ngưỡng
- `PB01` Unit: Tổng tiền luôn bằng tiền hàng trừ giảm giá cộng phí
- `PB02` Unit: Giảm giá không vượt 10% và không vượt trần
- `PB04` Unit: Nhận tại quầy không bao giờ đắt hơn giao hàng
- `UI01` E2E: Trang ưu đãi nêu đủ điều kiện MOC10
- `UI02` E2E: MOC10 trên giỏ 100.000 đồng cho tổng 105.000 đồng
- `UI03` E2E: Đổi sang nhận tại quầy bỏ phí và ẩn địa chỉ
- `UN01` Unit: Giỏ rỗng không phát sinh phí giao hàng
- `UN02` Unit: Mã ưu đãi phải là chuỗi
- `UN35` Unit: Không nhập mã thì không có ưu đãi

### RQ04. Xác thực thông tin khách và nội dung JSON

- `AP02` API: Họ tên là đối tượng JSON bị từ chối
- `API17` Unit: Dữ liệu tổng hợp hợp lệ, khoảng trắng đầu cuối được cắt
- `API18` Unit: Từ chối số điện thoại 091234567
- `API22` API: Từ chối giỏ rỗng
- `API23` API: Từ chối điện thoại sai và chỉ rõ trường lỗi
- `BN13` Unit: Họ tên 1 ký tự bị từ chối
- `BN14` Unit: Họ tên 2 ký tự hợp lệ
- `BN15` Unit: Họ tên 80 ký tự hợp lệ
- `BN16` Unit: Họ tên 81 ký tự bị từ chối
- `BN17` Unit: Từ chối số điện thoại 1900000000
- `BN19` Unit: Từ chối số điện thoại 09000000000
- `BN20` Unit: Từ chối số điện thoại 09abcdefgh
- `BN21` Unit: Ghi chú đơn 200 ký tự hợp lệ
- `BN22` Unit: Ghi chú đơn 201 ký tự bị từ chối
- `BN23` API: Nội dung JSON null trả về 400
- `BN24` API: Nội dung JSON [] trả về 400
- `BN25` API: Nội dung JSON { trả về 400
- `BN26` API: Thiếu items bị từ chối
- `BN27` API: Ghi chú món vượt 120 ký tự bị từ chối
- `E203` E2E: Gửi biểu mẫu trống báo lỗi từng trường và không gọi API
- `EX04` Unit: Nhận tại quầy không bắt buộc địa chỉ
- `EX05` Unit: Giao hàng thiếu địa chỉ bị chặn
- `UN16` Unit: Từ chối số điện thoại +84900000000
- `UN17` Unit: Địa chỉ 9 ký tự bị từ chối
- `UN18` Unit: Địa chỉ 10 ký tự hợp lệ
- `UN19` Unit: Địa chỉ 250 ký tự hợp lệ
- `UN20` Unit: Địa chỉ 251 ký tự bị từ chối
- `UN21` Unit: Đối tượng hoặc mảng không được ép thành họ tên
- `UN22` Unit: Thiếu toàn bộ thông tin trả lỗi cho từng trường bắt buộc
- `UN34` Unit: Từ chối số điện thoại 10900000000
- `UN36` Unit: Khách không hợp lệ bị chặn với lỗi của từng trường

### RQ05. Tạo đơn, chống tạo trùng, giao hàng hoặc nhận tại quầy

- `AP01` API: 20 yêu cầu đồng thời cùng khóa chỉ tạo một đơn
- `AP04` API: Khóa giao dịch dài 7 ký tự trả về 400
- `AP05` API: Khóa giao dịch dài 8 ký tự trả về 201
- `AP06` API: Khóa giao dịch dài 100 ký tự trả về 201
- `AP07` API: Khóa giao dịch dài 101 ký tự trả về 400
- `API19` API: Tạo đơn và bỏ qua số tiền do phía khách gửi lên
- `API20` API: Gửi lại cùng khóa nhận đúng đơn cũ
- `API21` API: Cùng khóa khác nội dung bị từ chối
- `E207` E2E: Mất phản hồi sau khi máy chủ đã tạo đơn, gửi lại không tạo đơn thứ hai
- `E209` E2E: Nhấn đúp nút đặt hàng chỉ gửi một yêu cầu
- `EX06` Unit: Từ chối điểm nhận không có thật
- `EX07` Unit: Từ chối hình thức nhận không có thật
- `EX13` API: Tạo đơn nhận tại quầy không cần địa chỉ
- `EX14` API: Gửi lại đơn nhận tại quầy trả về cùng mã đơn
- `EX15` API: Đổi điểm nhận với cùng khóa bị chặn
- `EX16` API: Từ chối điểm nhận không hợp lệ
- `UI04` E2E: Đặt đơn nhận tại quầy, giao diện khớp phản hồi máy chủ
- `UN14` Unit: Mặc định là giao hàng và không giữ điểm nhận thừa
- `UN15` Unit: Nhận cả hai điểm Studio và Garden
- `UN29` Unit: Mã đơn tăng dần và thời điểm lấy từ đồng hồ được truyền vào
- `UN30` Unit: Gửi lại cùng khóa không tạo đơn mới
- `UN31` Unit: Cùng khóa nhưng khác nội dung là xung đột
- `UN33` Unit: Đơn bị từ chối không chiếm khóa
- `UN37` Unit: Đơn trả về đủ trường và áp dụng đúng ưu đãi
- `UN38` Unit: Không gửi mã ưu đãi thì đơn không được giảm giá

### RQ06. Lịch sử đơn, đặt lại và khôi phục giỏ từ trình duyệt

- `E211` E2E: localStorage hỏng không làm sập trang
- `EX08` Unit: Đặt lại vào giỏ trống
- `EX09` Unit: Gộp cùng tùy chọn và không sửa giỏ nguồn
- `EX10` Unit: Vượt 10 ly bị chặn, giỏ nguồn giữ nguyên
- `EX11` Unit: Khác size tạo dòng riêng
- `EX12` Unit: Món không còn tồn tại bị chặn
- `PB05` Unit: Khôi phục giỏ hợp lệ giữ nguyên tổng tiền với mọi dữ liệu rác chen vào
- `UI05` E2E: Lịch sử giữ đơn vừa đặt sau khi tải lại trang
- `UI06` E2E: Đặt lại thêm đúng món và không chép ưu đãi cũ
- `UN09` Unit: Đơn không có món thì không đặt lại được
- `UN10` Unit: Giỏ đầy 50 dòng từ chối dòng thứ 51
- `UN11` Unit: Bỏ dòng hỏng, giữ dòng hợp lệ
- `UN12` Unit: Dữ liệu không phải mảng trả về giỏ rỗng
- `UN13` Unit: Các dòng trùng không làm giỏ vượt 10 ly

### RQ07. Thực nghiệm tải ở mức 1, 10, 30 luồng và lưu kết quả đúng cấu trúc

- `AP19` API: Chưa chạy kịch bản nào thì trạng thái là idle
- `AP20` API: Từ chối mức đồng thời ngoài 1, 10, 30
- `AP21` API: Chạy 10 luồng, chặn kịch bản thứ hai và lưu kết quả
- `BN29` API: Danh sách kết quả bỏ qua tệp tổng hợp

### RQ08. Máy chủ không sập trước yêu cầu sai và trả mã trạng thái đúng nghĩa

- `AP11` API: Đường dẫn &quot;//&quot; trả 400 và không làm sập máy chủ
- `AP12` API: Nội dung vượt 20.000 byte trả về 413
- `AP13` API: Thiếu Content-Type JSON trả về 415
- `AP14` API: Sai phương thức trả về 405 kèm tiêu đề Allow
- `AP15` API: Đường dẫn lạ trả về 404 dạng JSON
- `AP18` API: Lỗi nội bộ trả về 500 chung chung, không lộ chi tiết
- `AP22` API: Nội dung yêu cầu đo tải vượt 1.000 byte trả về 413
- `BN28` API: Máy chủ vẫn phục vụ sau một loạt dữ liệu sai
- `E208` E2E: Máy chủ trả 503 thì giữ nguyên giỏ và biểu mẫu
- `E210` E2E: Không tải được danh mục thì báo rõ thay vì để trang trắng
- `UN32` Unit: Kho khóa có giới hạn và bỏ khóa cũ nhất

### RQ09. Phản hồi API khớp đặc tả OpenAPI

- `CT01` API: GET /api/products khớp đặc tả
- `CT02` API: GET /api/health khớp đặc tả
- `CT03` API: GET /api/work khớp đặc tả
- `CT04` API: GET /api/load khớp đặc tả
- `CT05` API: GET /api/results khớp đặc tả
- `CT06` API: Mọi nhánh của POST /api/orders khớp đặc tả

### RQ10. Bảo mật cơ bản: tiêu đề HTTP, chống chèn mã, không lộ tệp và thông tin cá nhân

- `AP08` API: Phản hồi không trả lại thông tin cá nhân
- `AP16` API: Không đọc được tệp ngoài danh sách cho phép
- `AP17` API: Trang và API đều có tiêu đề bảo mật
- `E212` E2E: Ghi chú chứa HTML được hiển thị như văn bản

### RQ11. Khả năng tiếp cận theo WCAG 2.2 mức AA và dùng được bằng bàn phím

- `AX01` E2E: Trang #home không có vi phạm
- `AX02` E2E: Trang #menu không có vi phạm
- `AX03` E2E: Trang #offers không có vi phạm
- `AX04` E2E: Trang #orders không có vi phạm
- `AX05` E2E: Trang #story không có vi phạm
- `AX06` E2E: Trang #contact không có vi phạm
- `AX07` E2E: Giỏ hàng và trang đặt món không có vi phạm
- `AX08` E2E: Trang Lab không có vi phạm
- `AX09` E2E: Dùng được giỏ hàng chỉ bằng bàn phím
- `AX10` E2E: Hộp chi tiết, tìm kiếm, xác nhận và lịch sử không có vi phạm

### RQ12. Bố cục dùng được từ 320 px đến màn hình máy tính

- `RS01` E2E: Không trang nào tràn ngang
- `RS02` E2E: Điều hướng tới Ưu đãi được trên mọi khổ màn hình
- `RS03` E2E: Trang Lab không tràn ngang
