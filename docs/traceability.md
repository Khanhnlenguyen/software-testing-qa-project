# Ma trận truy vết yêu cầu

> Tệp này do `npm run docs:catalog` sinh ra từ kết quả chạy thật. Không sửa tay.

Tổng cộng **329 ca** phủ **17 yêu cầu**. Danh sách chi tiết nằm trong [test-catalog.csv](test-catalog.csv).

| Yêu cầu | Nội dung | Unit | API | E2E | Tổng |
| --- | --- | :---: | :---: | :---: | :---: |
| RQ01 | Danh mục 6 món, tìm kiếm không dấu, lọc, sắp xếp và tài nguyên tải đúng | 6 | 11 | 2 | 19 |
| RQ02 | Giá theo size, tùy chọn hợp lệ, mỗi tùy chọn 1–10 ly, tối đa 50 dòng | 20 | 1 | 2 | 23 |
| RQ03 | Ba mã ưu đãi MOC10, CHIEU20, FREESHIP đúng điều kiện; phí giao 15.000 đồng, miễn từ 200.000 đồng | 42 | 1 | 7 | 50 |
| RQ04 | Xác thực thông tin khách và nội dung JSON | 22 | 8 | 1 | 31 |
| RQ05 | Tạo đơn, chống tạo trùng, giao hàng hoặc nhận tại quầy | 18 | 12 | 3 | 33 |
| RQ06 | Lịch sử đơn, đặt lại và khôi phục giỏ từ trình duyệt | 11 | – | 3 | 14 |
| RQ07 | Thực nghiệm tải ở mức 1, 10, 30 luồng và lưu kết quả đúng cấu trúc | – | 4 | – | 4 |
| RQ08 | Máy chủ không sập trước yêu cầu sai và trả mã trạng thái đúng nghĩa | 1 | 11 | 2 | 14 |
| RQ09 | Phản hồi API khớp đặc tả OpenAPI | – | 9 | – | 9 |
| RQ10 | Bảo mật cơ bản: tiêu đề HTTP, chống chèn mã, không lộ tệp và thông tin cá nhân | 3 | 3 | 1 | 7 |
| RQ11 | Khả năng tiếp cận theo WCAG 2.2 mức AA và dùng được bằng bàn phím | – | – | 14 | 14 |
| RQ12 | Bố cục dùng được từ 320 px đến màn hình máy tính | – | – | 8 | 8 |
| RQ13 | Theo dõi đơn theo mã, hành trình tự chuyển trạng thái, hủy được trước khi pha chế | 34 | 5 | 6 | 45 |
| RQ14 | Cài như ứng dụng, xem thực đơn và giỏ hàng khi mất mạng | – | 2 | 4 | 6 |
| RQ15 | Trò chơi Săn lỗi: mọi màn đều giải được, chấm điểm đúng luật, giữ tiến độ | 32 | – | 7 | 39 |
| RQ16 | Trang Chất lượng hiển thị đúng số liệu đo thật và tra cứu được mọi ca kiểm thử | – | – | 6 | 6 |
| RQ17 | Bản đám mây hoạt động giống máy chủ cục bộ và không mở tuyến đo tải | – | 7 | – | 7 |
| **Tổng** |  | **189** | **74** | **66** | **329** |

## Ca kiểm thử theo yêu cầu

### RQ01. Danh mục 6 món, tìm kiếm không dấu, lọc, sắp xếp và tài nguyên tải đúng

- `AP09` API: HEAD trả tiêu đề mà không có nội dung
- `AP10` API: Trình duyệt xin favicon nhận được ảnh
- `AP28` API: Trang /san-loi được phục vụ
- `AP29` API: Trang /chat-luong được phục vụ
- `AP30` API: Mọi liên kết và tài nguyên trong các trang đều tồn tại
- `AP31` API: Mọi mô-đun được import trong trình duyệt đều tải được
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
- `UN04` Unit: Từ chối số lượng "2"
- `UN05` Unit: Chấp nhận mọi tổ hợp tùy chọn hợp lệ
- `UN06` Unit: Tách một tùy chọn thành nhiều dòng không vượt được giới hạn 10 ly
- `UN07` Unit: Giỏ nhận tối đa 50 dòng
- `UN08` Unit: Khóa dòng món phân biệt từng tùy chọn, bỏ qua số lượng

### RQ03. Ba mã ưu đãi MOC10, CHIEU20, FREESHIP đúng điều kiện; phí giao 15.000 đồng, miễn từ 200.000 đồng

- `AP39` API: Máy chủ từ chối CHIEU20 ngoài khung giờ dù trình duyệt vẫn gửi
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
- `E213` E2E: Buổi chiều, giỏ trà được gợi ý CHIEU20 và áp dụng bằng một lần nhấn
- `E214` E2E: Mã hết giờ được giải thích và đơn vẫn đặt được theo giá thường
- `E215` E2E: FREESHIP chọn từ trang Ưu đãi bỏ phí giao hàng
- `EX01` Unit: Nhận tại quầy không tính phí với 1 ly
- `EX02` Unit: Nhận tại quầy kết hợp MOC10
- `EX03` Unit: Giao hàng vẫn tính phí khi dưới ngưỡng
- `PB01` Unit: Tổng tiền luôn bằng tiền hàng trừ giảm giá cộng phí
- `PB02` Unit: Giảm giá không vượt 10% và không vượt trần
- `PB04` Unit: Nhận tại quầy không bao giờ đắt hơn giao hàng
- `PB06` Unit: Báo giá không bao giờ lỗi và không bao giờ đắt hơn khi thêm mã
- `PB07` Unit: Dùng mã được gợi ý tiết kiệm đúng số tiền đã hứa và là mức tốt nhất
- `PM01` Unit: CHIEU20 lúc 13:59:59.999 bị từ chối
- `PM02` Unit: CHIEU20 lúc 14:00 được áp dụng
- `PM03` Unit: CHIEU20 lúc 16:59:59.999 được áp dụng
- `PM04` Unit: CHIEU20 lúc 17:00 bị từ chối
- `PM05` Unit: CHIEU20 lúc 00:00 bị từ chối
- `PM06` Unit: Khung giờ tính theo giờ Việt Nam dù máy chủ ở múi giờ khác
- `PM07` Unit: CHIEU20 chỉ giảm trên Trà & Matcha
- `PM08` Unit: CHIEU20 bị từ chối khi giỏ không có Trà & Matcha
- `PM09` Unit: Tiền trà 195000 đồng được CHIEU20 giảm 39000 đồng
- `PM10` Unit: Tiền trà 200000 đồng được CHIEU20 giảm 40000 đồng
- `PM11` Unit: Tiền trà 220000 đồng được CHIEU20 giảm 40000 đồng
- `PM12` Unit: Tiền hàng 79.000 đồng chưa đủ điều kiện
- `PM13` Unit: Đúng 80.000 đồng được miễn phí giao hàng và không giảm tiền hàng
- `PM14` Unit: FREESHIP bị từ chối khi nhận tại quầy
- `PM15` Unit: Mã hết hiệu lực được nêu lý do và đơn quay về giá thường
- `PM16` Unit: Gợi ý mã tiết kiệm nhiều nhất cho giỏ hiện tại
- `PM17` Unit: Không gợi ý khi đang dùng mã tốt nhất hoặc mã khác chỉ ngang bằng
- `PM18` Unit: Đơn đã miễn phí giao hàng thì không gợi ý FREESHIP
- `PM19` Unit: Giỏ rỗng không có gợi ý và không báo lỗi
- `PM20` Unit: Đếm ngược đúng tới lần đóng và lần mở kế tiếp
- `PM21` Unit: Mọi tổ hợp mã, hình thức, giờ và giỏ hàng khớp cách tính độc lập
- `PM22` Unit: Lời giới thiệu của mỗi mã nêu đúng con số đang áp dụng
- `UI01` E2E: Trang ưu đãi nêu đủ ba mã và điều kiện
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
- `KV01` Unit: Kho bộ nhớ trả null khi không có đơn
- `KV02` Unit: Kho bộ nhớ không ghi đè đơn đã có
- `KV03` Unit: 20 lệnh tạo đồng thời trên kho bộ nhớ chỉ một lệnh thắng
- `KV11` Unit: Kho Netlify Blobs trả null khi không có đơn
- `KV12` Unit: Kho Netlify Blobs không ghi đè đơn đã có
- `KV13` Unit: 20 lệnh tạo đồng thời trên kho Netlify Blobs chỉ một lệnh thắng
- `UI04` E2E: Đặt đơn nhận tại quầy, giao diện khớp phản hồi máy chủ
- `UN14` Unit: Mặc định là giao hàng và không giữ điểm nhận thừa
- `UN15` Unit: Nhận cả hai điểm Studio và Garden
- `UN29` Unit: Đơn trả về đủ trường, đúng ưu đãi và thời điểm của đồng hồ
- `UN30` Unit: Gửi lại cùng khóa nhận đúng đơn cũ
- `UN31` Unit: Cùng khóa nhưng khác nội dung là xung đột
- `UN33` Unit: Đơn bị từ chối không chiếm khóa
- `UN38` Unit: Không gửi mã ưu đãi thì đơn không được giảm giá
- `UN39` Unit: Items không phải mảng bị từ chối với thông báo rõ ràng
- `UN40` Unit: Đơn đặt lúc 16:59 với CHIEU20 vẫn gửi lại được sau 17:00
- `UN47` Unit: Không truyền đồng hồ thì dùng giờ hệ thống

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

- `AP11` API: Đường dẫn "//" trả 400 và không làm sập máy chủ
- `AP12` API: Nội dung vượt 20.000 byte trả về 413
- `AP13` API: Content-Type sai hoặc bị bỏ trống trả về 415
- `AP14` API: Sai phương thức trả về 405 kèm tiêu đề Allow
- `AP15` API: Đường dẫn API lạ trả về 404 dạng JSON
- `AP18` API: Lỗi nội bộ trả về 500 chung chung, không lộ chi tiết
- `AP22` API: Nội dung yêu cầu đo tải vượt 1.000 byte trả về 413
- `AP25` API: Trang lạ trả 404 kèm trang hướng dẫn quay về
- `AP26` API: Phương thức TRACE bị từ chối mà không làm sập máy chủ
- `AP27` API: Khách ngắt kết nối giữa chừng không làm sập máy chủ
- `BN28` API: Máy chủ vẫn phục vụ sau một loạt dữ liệu sai
- `E208` E2E: Máy chủ trả 503 thì giữ nguyên giỏ và biểu mẫu
- `E210` E2E: Không tải được danh mục thì báo rõ thay vì để trang trắng
- `UN32` Unit: Kho bộ nhớ có giới hạn và bỏ đơn cũ nhất trước

### RQ09. Phản hồi API khớp đặc tả OpenAPI

- `CT01` API: GET /api/products khớp đặc tả
- `CT02` API: GET /api/health khớp đặc tả
- `CT03` API: GET /api/work khớp đặc tả
- `CT04` API: GET /api/load khớp đặc tả
- `CT05` API: GET /api/results khớp đặc tả
- `CT06` API: Mọi nhánh của POST /api/orders khớp đặc tả
- `CT07` API: GET /api/promotions khớp đặc tả
- `CT08` API: Tra và hủy đơn khớp đặc tả ở mọi trạng thái và mọi mã lỗi
- `CT09` API: Đặc tả nêu đúng các mã ưu đãi đang có trong mã nguồn

### RQ10. Bảo mật cơ bản: tiêu đề HTTP, chống chèn mã, không lộ tệp và thông tin cá nhân

- `AP08` API: Phản hồi không trả lại thông tin cá nhân
- `AP16` API: Không đọc được tệp ngoài danh sách cho phép
- `AP17` API: Trang và API đều có tiêu đề bảo mật
- `E212` E2E: Ghi chú chứa HTML được hiển thị như văn bản
- `OI16` Unit: Dấu vân tay là 64 ký tự hex và đổi khi nội dung hoặc khóa đổi
- `UN41` Unit: Kho đơn không chứa tên, điện thoại, địa chỉ hay ghi chú
- `UN46` Unit: Dọn kho xóa đúng đơn quá hạn cùng lệnh hủy của nó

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
- `AX11` E2E: Trang #track không có vi phạm
- `AX12` E2E: Trò chơi Săn lỗi không có vi phạm ở cả hai chế độ
- `AX13` E2E: Trang Chất lượng không có vi phạm
- `AX14` E2E: Trang theo dõi có đơn không có vi phạm

### RQ12. Bố cục dùng được từ 320 px đến màn hình máy tính

- `PF01` E2E: Trang chủ tải dưới 850 KB và không xô lệch bố cục
- `PF02` E2E: Không trang nào tải tài nguyên từ máy chủ bên ngoài
- `RS01` E2E: Không trang nào tràn ngang
- `RS02` E2E: Điều hướng tới Ưu đãi được trên mọi khổ màn hình
- `RS03` E2E: Trang /lab không tràn ngang
- `RS04` E2E: Trang /san-loi không tràn ngang
- `RS05` E2E: Trang /chat-luong không tràn ngang
- `RS06` E2E: Trang /duong-dan-la không tràn ngang

### RQ13. Theo dõi đơn theo mã, hành trình tự chuyển trạng thái, hủy được trước khi pha chế

- `AP34` API: Tra đơn bằng mã nhận đúng nội dung vừa đặt
- `AP35` API: Đơn đi trọn hành trình theo thời gian
- `AP36` API: Hủy đơn mới, hủy lại vẫn trả 200
- `AP37` API: Hủy đơn đang pha trả 409
- `AP38` API: Mã không tồn tại và mã sai dạng đều trả 404 giống nhau
- `E216` E2E: Từ trang xác nhận mở được hành trình của đúng đơn vừa đặt
- `E217` E2E: Hủy đơn mới, lịch sử và lần mở sau đều thấy đã hủy
- `E218` E2E: Trang tự cập nhật khi đơn tới mốc kế tiếp, không cần tải lại
- `E219` E2E: Bấm hủy đúng lúc quầy vừa pha thì được báo và thấy trạng thái mới
- `E220` E2E: Gõ mã viết thường, thiếu gạch nối vẫn tìm đúng đơn
- `E221` E2E: Mã sai dạng và mã không tồn tại được báo khác nhau
- `KV04` Unit: Kho bộ nhớ giữ thời điểm hủy đầu tiên
- `KV14` Unit: Kho Netlify Blobs giữ thời điểm hủy đầu tiên
- `OI01` Unit: Cùng khóa luôn cho cùng mã, khác khóa cho mã khác
- `OI02` Unit: Mã dùng đều cả 32 ký tự của bảng chữ cái
- `OI03` Unit: Hiểu mã gõ tay "MOC-8SPK6-1MYBQ"
- `OI04` Unit: Hiểu mã gõ tay "  moc 8spk6 1mybq "
- `OI05` Unit: Hiểu mã gõ tay "8SPK61MYBQ"
- `OI06` Unit: Hiểu mã gõ tay "MOC-8SPK6-LMYBQ"
- `OI07` Unit: Hiểu mã gõ tay "moc-8spk6-imybq"
- `OI08` Unit: Chữ O được hiểu là số 0, kể cả khi mã bắt đầu giống tiền tố
- `OI09` Unit: Từ chối mã không hợp lệ ""
- `OI10` Unit: Từ chối mã không hợp lệ "MOC-00001"
- `OI11` Unit: Từ chối mã không hợp lệ "MOC-8SPK6-1MYBQ9"
- `OI12` Unit: Từ chối mã không hợp lệ "MOC-8SPK6-1MYBU"
- `OI13` Unit: Từ chối mã không hợp lệ "../../etc/passwd"
- `OI14` Unit: Từ chối mã không hợp lệ "ABC-8SPK6-1MYBQ"
- `OI15` Unit: Máy chủ chỉ nhận đúng dạng mã, không nhận phần thừa ở hai đầu
- `ST01` Unit: Sau 0 giây đơn giao hàng ở trạng thái received
- `ST02` Unit: Sau 29.999 giây đơn giao hàng ở trạng thái received
- `ST03` Unit: Sau 30 giây đơn giao hàng ở trạng thái preparing
- `ST04` Unit: Sau 89.999 giây đơn giao hàng ở trạng thái preparing
- `ST05` Unit: Sau 90 giây đơn giao hàng ở trạng thái delivering
- `ST06` Unit: Sau 179.999 giây đơn giao hàng ở trạng thái delivering
- `ST07` Unit: Sau 180 giây đơn giao hàng ở trạng thái completed
- `ST08` Unit: Sau 86400 giây đơn giao hàng ở trạng thái completed
- `ST09` Unit: Đơn nhận tại quầy đi qua bước sẵn sàng thay cho đang giao
- `ST10` Unit: Mỗi bước có thời điểm dự kiến tính từ lúc đặt
- `ST11` Unit: Đơn đã hủy giữ nguyên trạng thái dù thời gian trôi qua
- `ST12` Unit: Đồng hồ chạy lùi không làm mất trạng thái
- `ST13` Unit: Mọi trạng thái đều có nhãn tiếng Việt
- `UN42` Unit: Hủy được ngay trước mốc pha chế
- `UN43` Unit: Không hủy được từ đúng mốc pha chế
- `UN44` Unit: Hủy lần hai trả về cùng kết quả, giữ thời điểm hủy đầu tiên
- `UN45` Unit: Tìm và hủy mã không tồn tại trả về null

### RQ14. Cài như ứng dụng, xem thực đơn và giỏ hàng khi mất mạng

- `AP32` API: Manifest đủ trường để cài và biểu tượng đúng kích thước khai báo
- `AP33` API: Danh sách lưu sẵn của service worker đủ và không trỏ tới tệp thiếu
- `OF01` E2E: Mất mạng vẫn mở được trang, thực đơn, ảnh và giỏ hàng
- `OF02` E2E: Đặt đơn khi mất mạng được giữ lại, có mạng gửi lại là xong
- `OF03` E2E: Đơn hàng không bao giờ nằm trong bộ nhớ đệm
- `OF04` E2E: Trò chơi đã mở một lần thì chơi được khi mất mạng

### RQ15. Trò chơi Săn lỗi: mọi màn đều giải được, chấm điểm đúng luật, giữ tiến độ

- `BH01` Unit: Bộ ca mẫu của mỗi màn bắt được mọi biến thể lỗi
- `BH02` Unit: Bộ ca mẫu không có ca thừa: bỏ ca nào cũng lọt lỗi
- `BH03` Unit: Đầu vào điền sẵn không làm lộ lỗi nào
- `BH04` Unit: Mọi ca mẫu đều nhập được qua biểu mẫu
- `BH05` Unit: Kết quả đúng luôn nằm trong các lựa chọn của người chơi
- `BH06` Unit: Định danh màn và tên biến thể không trùng nhau
- `BH07` Unit: Màn ngay-trong-thang trả 28 với 2, 1900
- `BH08` Unit: Màn ngay-trong-thang trả 29 với 2, 2000
- `BH09` Unit: Màn ngay-trong-thang trả 30 với 4, 2026
- `BH10` Unit: Màn gio-vang trả Áp dụng với 16:59
- `BH11` Unit: Màn gio-vang trả Không áp dụng với 17:00
- `BH12` Unit: Màn trum-cuoi trả 180000 với 200000, Có
- `BH13` Unit: Màn trum-cuoi trả 205000 với 190000, Không
- `BH14` Unit: Màn freeship trả Không áp dụng với Tại quầy, 200000, Có
- `BH15` Unit: Màn trang-thai-don trả Hoàn tất với Đang pha, Giao xong
- `BH16` Unit: Màn size-l trả 110000 với L, 2
- `BH17` Unit: Chỉ tính là tìm thấy lỗi khi người chơi nói đúng kết quả mong đợi
- `BH18` Unit: 4 ca được 3 sao
- `BH19` Unit: 5 ca được 2 sao
- `BH20` Unit: 8 ca được 2 sao
- `BH21` Unit: 9 ca được 1 sao
- `BH22` Unit: 3 ca, có ca đọc nhầm đặc tả, được 2 sao
- `BH23` Unit: 21 ca, có ca đọc nhầm đặc tả, được 1 sao
- `BH24` Unit: Màn chỉ cần một ca vẫn cho hai lần thử để đạt ba sao
- `BH25` Unit: Bộ ca thiếu không được sao, bộ ca dư bị giảm sao
- `BH26` Unit: Ma trận ghi rõ ca nào bắt được biến thể nào
- `BH27` Unit: Lượt mới ưu tiên biến thể chưa bắt được
- `BH28` Unit: Giá trị ngoài miền hoặc bỏ trống được báo rõ
- `BH29` Unit: Tiến độ hỏng hoặc bị sửa tay chỉ giữ lại phần hợp lệ
- `BH30` Unit: Cấp bậc đổi đúng tại từng mốc sao
- `BH31` Unit: Giá trị ở đúng hai mép của ô nhập được chấp nhận, khoảng trắng bị bỏ
- `BH32` Unit: Kết luận của ca trùng với tên lớp hiển thị trên giao diện
- `GM01` E2E: Tìm ra lỗi nhận 11 ly, được ba sao và ghim tiêu bản
- `GM02` E2E: Đoán sai kết quả mong đợi thì không được tính và mất một sao
- `GM03` E2E: Chế độ thiết kế chấm điểm như kiểm thử đột biến
- `GM04` E2E: Tiến độ còn nguyên sau khi tải lại và xóa được
- `GM05` E2E: Nhập thiếu hoặc ngoài miền được nhắc và không tốn lượt
- `GM06` E2E: Chơi trọn một màn chỉ bằng bàn phím
- `GM07` E2E: Chuyển màn bằng danh sách và nút màn tiếp theo

### RQ16. Trang Chất lượng hiển thị đúng số liệu đo thật và tra cứu được mọi ca kiểm thử

- `QD01` E2E: Các con số đầu trang khớp dữ liệu đo
- `QD02` E2E: Bảng truy vết phủ mọi yêu cầu và cộng đúng số ca
- `QD03` E2E: Lọc danh sách ca theo từ khóa không dấu, tầng và yêu cầu
- `QD04` E2E: Nhấn một ô truy vết thì danh sách lọc đúng ô đó
- `QD05` E2E: Chuyển giữa thư viện gốc và bản sửa
- `QD06` E2E: Đưa chuột hoặc bàn phím vào cột đều thấy số liệu

### RQ17. Bản đám mây hoạt động giống máy chủ cục bộ và không mở tuyến đo tải

- `CL01` API: Đặt, tra, hủy và gửi lại đơn trên kho Blobs
- `CL02` API: 20 yêu cầu cùng khóa tới nhiều phiên bản hàm chỉ tạo một đơn
- `CL03` API: Tuyến đo tải không mở ra ngoài Internet
- `CL04` API: Hàm đám mây tự gắn tiêu đề bảo mật cho mọi phản hồi
- `CL05` API: Health báo đúng môi trường và khớp đặc tả
- `CL06` API: Đám mây và máy chủ cục bộ trả lời giống nhau với cùng yêu cầu
- `CL07` API: Yêu cầu không có nội dung được trả lời 400 thay vì lỗi 500
