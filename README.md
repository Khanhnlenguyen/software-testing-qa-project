<div align="center">

<img src="docs/images/quay-pha.webp" alt="Quầy pha: ly nước 3D được rót, thêm đá và khuấy theo lựa chọn của khách" width="100%">

# Mộc Coffee House: Dự án kiểm thử phần mềm

**Một quán nước trên web với ly nước 3D pha theo ý khách, và bốn căn phòng để bạn tự tay phá rồi xem bộ kiểm thử có phát hiện ra không**

### [Mở web chạy thật →](https://moc-coffee-house-qa.netlify.app)

[![CI](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)
[![Netlify](https://img.shields.io/badge/Netlify-%C4%91ang_ch%E1%BA%A1y-00C7B7?logo=netlify&logoColor=white)](https://moc-coffee-house-qa.netlify.app)
![Playwright](https://img.shields.io/badge/Playwright-Chromium_%C2%B7_Firefox_%C2%B7_WebKit-2EAD33)
![.NET 8](https://img.shields.io/badge/.NET-8-512BD4?logo=dotnet&logoColor=white)
![Độ phủ](https://img.shields.io/badge/%C4%90%E1%BB%99_ph%E1%BB%A7-99%2C7%25-2E7D32)
![Điểm đột biến](https://img.shields.io/badge/%C4%90i%E1%BB%83m_%C4%91%E1%BB%99t_bi%E1%BA%BFn-99%2C5%25-2E7D32)
![WCAG 2.2 AA](https://img.shields.io/badge/axe--core-WCAG_2.2_AA-005A9C)

Dự án cá nhân của **Nguyễn Lê Nguyên Khánh**<br>
Học phần Đảm bảo chất lượng và Kiểm thử phần mềm, Trường Đại học Công nghiệp TP. Hồ Chí Minh

[English](README.en.md) · [Tham quan](#tham-quan) · [Kết quả](#kết-quả) · [Lỗi tìm được](#lỗi-tìm-được) · [Bên trong](#bên-trong) · [Hiệu năng](#hiệu-năng) · [Chạy thử](#chạy-thử) · [DevTools](#thực-hành-chrome-devtools)

</div>

---

## Dự án làm gì

Một đơn hàng có thể hiển thị đúng trên màn hình mà vẫn sai ở máy chủ. Khách cũng có thể bị tính tiền hai lần chỉ vì mạng rớt đúng lúc. Dự án xây một cửa hàng nhỏ có đủ những tình huống đó, kiểm thử nó ở nhiều tầng, rồi đưa lên Internet cùng toàn bộ số liệu kiểm thử.

| Khu vực trên web | Có gì |
|---|---|
| [Cửa hàng](https://moc-coffee-house-qa.netlify.app) | Quầy pha 3D, ba mã ưu đãi, theo dõi và hủy đơn, giao diện sáng và tối, dùng được khi mất mạng |
| [Phòng đột biến](https://moc-coffee-house-qa.netlify.app/dot-bien) | Cấy lỗi vào mã nguồn thật, bộ kiểm thử chạy ngay trong trình duyệt của bạn |
| [Phòng mất mạng](https://moc-coffee-house-qa.netlify.app/mat-mang) | Cho 1.000 khách đặt đơn qua mạng rớt gói và đếm số đơn trùng |
| [Săn lỗi](https://moc-coffee-house-qa.netlify.app/san-loi) | Trò chơi 10 màn luyện thiết kế ca kiểm thử, mỗi ngày có một lỗi chung cho mọi người |
| [Chất lượng](https://moc-coffee-house-qa.netlify.app/chat-luong) | Độ phủ, đột biến, tải, Lighthouse, truy vết và tra cứu từng ca, vẽ từ số liệu đo thật |
| [DevTools Lab](https://moc-coffee-house-qa.netlify.app/lab) | Khu vực thực hành Chrome DevTools |

## Tham quan

### Quầy pha 3D

<div align="center"><img src="docs/images/sau-mon.jpg" alt="Sáu món nước do trình duyệt vẽ: cà phê sữa đá, cold brew cam, espresso, matcha latte, trà đào cam sả, trà chanh bạc hà" width="92%"></div>

Sáu ly trên không phải ảnh chụp. Trình duyệt dò từng tia sáng qua thành ly, nước và đá để vẽ ra chúng, không dùng thư viện 3D. Đổi cỡ ly, độ ngọt hay lượng đá thì mực nước, màu nước và số viên đá đổi theo. Chạm vào ly để khuấy.

Hình dưới lấy từ chính phần tính toán của quầy pha: thả sáu viên đá vào ly cà phê sữa đá cỡ M, đá chìm xuống, nổi lên rồi đứng yên, mực nước dừng ở 9,5 cm.

<div align="center"><img src="docs/bieu-do/ly-nuoc.png" alt="Mặt cắt ly nước với sáu viên đá, độ cao từng viên đá theo thời gian và mực nước theo lượng đổ vào" width="100%"></div>

### Phòng đột biến

<div align="center"><img src="docs/images/dot-bien.webp" alt="Cấy hơn 500 đột biến vào mã nguồn và xem bộ kiểm thử bắt từng cái" width="92%"></div>

Chọn một dòng mã, đổi `>=` thành `>`, và 150 ca unit test thật chạy lại ngay trên máy bạn. Ca nào chuyển đỏ sẽ hiện kết quả mong đợi và kết quả nhận được. Nút **Cấy tất cả** thử cả 506 đột biến trong vài giây rồi so từng tệp với kết quả Stryker ghi được trên Node.

Bộ kiểm thử vốn viết cho Node.js. Sơ đồ dưới đây cho thấy vì sao nó chạy được trong trình duyệt:

<div align="center"><img src="docs/so-do/phong-dot-bien.svg" alt="Stryker cấy đột biến vào mã nguồn, esbuild ghép với unit test, Web Worker chạy trong trình duyệt và so với kết quả trên Node" width="100%"></div>

### Phòng mất mạng

<div align="center"><img src="docs/images/mat-mang.jpg" alt="Cùng một chuỗi rớt gói: giữ khóa chống trùng thì có một đơn, không giữ thì máy chủ ghi ba đơn" width="92%"></div>

Hai khách gặp đúng một chuỗi rớt gói như nhau. Người giữ khóa chống trùng có một đơn, người kia bị tính tiền ba lần. Trang này chạy chính tệp `order-service.mjs` của máy chủ.

Bấm **Cho 1.000 khách đặt đơn** để xem chuyện đó xảy ra với bao nhiêu người. Trong lượt chạy dưới đây, mạng rớt 25% gói tin: 264 khách bị ghi từ hai đơn trở lên nếu mỗi lần gửi dùng một khóa mới, và không có khách nào nếu giữ nguyên khóa. Các chấm mô phỏng bám sát công thức xác suất (đường liền), bộ kiểm thử cũng kiểm tra điều này.

<div align="center"><img src="docs/bieu-do/trung-don.png" alt="Tỉ lệ khách bị ghi trùng đơn theo tỉ lệ rớt gói, và số đơn mỗi khách nhận được khi giữ hoặc đổi khóa chống trùng" width="100%"></div>

### Những phần còn lại

<table>
  <tr>
    <td width="50%"><img src="docs/images/san-loi.gif" alt="Chơi một màn của trò Săn lỗi"><br><sub><b>Săn lỗi</b>: đọc đặc tả, chọn đầu vào, nói trước kết quả đúng rồi chạy</sub></td>
    <td width="50%"><img src="docs/images/quality.jpg" alt="Bảng điều khiển chất lượng"><br><sub><b>Chất lượng</b>: nhấn một ô truy vết để xem đúng các ca đó</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/sang-toi.jpg" alt="Trang chủ nửa sáng nửa tối"><br><sub><b>Sáng và tối</b>: theo hệ thống hoặc chọn tay, mọi trang đều qua kiểm tra tương phản</sub></td>
    <td><img src="docs/images/tracking.jpg" alt="Theo dõi đơn hàng"><br><sub><b>Theo dõi đơn</b>: trạng thái tự chuyển, hủy được trước khi pha chế</sub></td>
  </tr>
</table>

<div align="center"><img src="docs/images/dien-thoai.jpg" alt="Bốn trang trên điện thoại: quầy pha, thực đơn, phòng mất mạng, săn lỗi ở giao diện tối" width="92%"></div>

## Kết quả

<div align="center"><img src="docs/bieu-do/tong-quan.png" alt="258 ca unit, 82 ca API, 101 ca E2E; độ phủ dòng 99,7%, nhánh 98,9%, hàm 99,4%, đột biến bị phát hiện 99,5%" width="100%"></div>

| Bộ kiểm thử | Kết quả |
|---|---|
| Unit và API | **340/340 ca đạt** |
| E2E trên 6 cấu hình, 3 nhân trình duyệt | **101 ca, 379/379 lượt đạt** |
| Khả năng tiếp cận | **0 vi phạm** WCAG 2.2 AA do axe-core phát hiện |
| Độ phủ mã máy chủ | **99,7%** dòng, 98,9% nhánh, 99,4% hàm |
| Kiểm thử đột biến | **99,5%** đột biến bị phát hiện (1091/1096) |
| Unit test C# | **278/278 đạt**, cùng một bộ dữ liệu trên bản gốc và bản viết lại |

Số liệu đo ngày 24/12/2026. Mỗi ca kiểm thử web gắn với một trong 21 yêu cầu trong [ma trận truy vết](docs/traceability.md), được sinh tự động từ kết quả chạy. Bản rút gọn:

<div align="center"><img src="docs/bieu-do/truy-vet.png" alt="Số ca unit, API và E2E của từng yêu cầu trong 21 yêu cầu" width="100%"></div>

### Trình duyệt nào, màn hình nào

<div align="center"><img src="docs/bieu-do/trinh-duyet.png" alt="Số lượt E2E trên Chromium máy tính, Pixel 7, màn hình 320 px, khi mất mạng, Firefox và WebKit" width="92%"></div>

### Mã nào đã được chạy qua

<div align="center"><img src="docs/bieu-do/do-phu.png" alt="Độ phủ dòng, nhánh và hàm của bảy tệp chưa đạt 100%" width="92%"></div>

### Bộ kiểm thử có bắt được lỗi không

Độ phủ chỉ cho biết dòng nào đã chạy. Kiểm thử đột biến hỏi câu khó hơn: nếu dòng đó sai, có ca nào chuyển đỏ không?

<div align="center"><img src="docs/bieu-do/dot-bien.png" alt="Số đột biến bị phát hiện và sống sót ở từng tệp mã nguồn" width="92%"></div>

### Bốn phiên bản

<div align="center"><img src="docs/bieu-do/phien-ban.png" alt="Số ca kiểm thử web tăng từ 70 lên 168, 329 rồi 441; số lỗi được sửa ở từng phiên bản" width="100%"></div>

### Vài ca đáng xem

- **Mất mạng sau khi đơn đã tạo** (`E207`): test để máy chủ tạo đơn rồi cắt phản hồi. Khách nhấn gửi lại và nhận đúng đơn cũ, không có đơn thứ hai.
- **Kiểm thử dựa trên mô hình** (`MB01`): fast-check tự sinh các chuỗi đặt, gửi lại, hủy, tra cứu và chờ, rồi so máy chủ thật với một mô hình vài chục dòng.
- **Đá nổi đúng vật lý** (`BR12`): một viên đá thả vào ly phải nổi với 91,7% thể tích chìm. Ca này bắt được lỗi dừng mô phỏng ngay ở đỉnh nhịp bập bềnh.
- **Hai môi trường, một câu trả lời** (`CL06`): cùng 11 yêu cầu được gửi tới máy chủ cục bộ và API đám mây, từng phản hồi phải giống hệt nhau.
- **Kiểm thử công cụ kiểm thử** (`ML01`, `ML08`): hàm `assert` viết cho trình duyệt được so với bản gốc của Node trên 3.000 cặp giá trị ngẫu nhiên, và phòng đột biến phải khớp Stryker ở từng tệp.

### Kỹ thuật thiết kế ca

| Kỹ thuật | Dùng ở đâu | Ca tiêu biểu |
|---|---|---|
| Giá trị biên | Số ly, giờ ưu đãi, ngưỡng phí, độ dài họ tên, thời hạn hủy đơn | `BN10`, `BN13` đến `BN16` |
| Bảng quyết định | 2.544 tổ hợp mã, cách nhận, giờ và giỏ hàng, so với cách tính độc lập | `PM21` |
| Theo tính chất | Dữ liệu ngẫu nhiên cho hình học ly nước, vật lý của đá, đường truyền rớt gói | `BR02`, `BR14`, `NW06` |
| Dựa trên mô hình | Chuỗi thao tác ngẫu nhiên trên máy chủ thật so với mô hình rút gọn | `MB01` |
| Thống kê | 20.000 khách mô phỏng so với công thức xác suất | `NW09` |
| Hợp đồng | Mọi phản hồi của API phải khớp đặc tả OpenAPI | `CT01` đến `CT09` |
| So sánh hai bản | Máy chủ với đám mây, phòng đột biến với Stryker, `assert` tự viết với bản của Node | `CL06`, `ML08`, `ML01` |
| Tiêm lỗi | Cắt phản hồi, trả 503, mất mạng, hỏng dữ liệu trong trình duyệt | `E207`, `E208`, `OF02`, `E211` |

## Lỗi tìm được

<div align="center"><img src="docs/bieu-do/loi.png" alt="12 lỗi chia theo mức độ và theo cách tìm ra" width="100%"></div>

| Mã | Chuyện gì đã xảy ra | Cách sửa |
|---|---|---|
| BUG‑01 | Thẻ kết quả trong Lab hiện `undefined / undefined` | Chỉ đọc tệp kết quả đúng mẫu tên |
| BUG‑02 | Một yêu cầu `GET //` làm máy chủ dừng hẳn, mọi đơn trong bộ nhớ mất theo | Đường dẫn sai trả 400, mọi lỗi lạ được bắt lại và trả 500 |
| BUG‑03 | Tách một món thành hai dòng để mua 20 ly, vượt giới hạn 10 | Cộng số lượng theo tùy chọn trước khi tính tiền |
| BUG‑04 | Đơn được tạo với tên khách là `[object Object]` | Chỉ nhận giá trị kiểu chuỗi |
| BUG‑05 | Món thứ 51 làm giỏ hàng ngừng cập nhật | Kiểm tra giới hạn trước khi thay đổi giỏ |
| BUG‑06 | 14 kiểu chữ quá mờ so với chuẩn WCAG, chỗ thấp nhất 1,74:1 | Đổi màu chữ để đạt ít nhất 4,5:1, sửa nhãn và vai trò |
| BUG‑07 | Thiếu tiêu đề bảo mật, `POST /` vẫn trả 200 | Thêm tiêu đề cho mọi phản hồi, trả đúng 405 và 415 |
| BUG‑08 | Gửi 5 MB thì máy chủ đọc hết rồi mới từ chối | Dừng đọc khi vượt 1.000 byte và trả 413 |
| BUG‑09 | Một ca C# luôn đạt mà không kiểm tra gì | Sửa dữ liệu, bộ đọc CSV từ chối dòng thừa cột |
| BUG‑10 | Trang Săn lỗi và Chất lượng xô lệch mạnh khi dữ liệu về | Chỉ hiện nội dung khi đã đủ dữ liệu |
| BUG‑11 | Lệnh `npm run load` không khởi động được | Sửa đường dẫn và thêm ca chạy thử lệnh |
| BUG‑12 | Lượt đo tải mới bị báo lỗi khi bắt đầu ngay sau lượt trước | Mỗi lượt chỉ xử lý sự kiện thoát của chính nó |

Hai ảnh sau chụp BUG-01 trước và sau khi sửa, nhìn vào thẻ kết quả bên phải:

<table>
  <tr>
    <td width="50%"><img src="moc-coffee-house/evidence/2026-10-30/20-lab-defect.jpg" alt="Thẻ kết quả hiện undefined / undefined"></td>
    <td width="50%"><img src="moc-coffee-house/evidence/2026-10-30/21-lab-fixed.jpg" alt="Thẻ kết quả hiện 300 / 300"></td>
  </tr>
</table>

7 lỗi từ BUG-02 đến BUG-08 đã lọt qua toàn bộ 70 ca của phiên bản đầu. Tất cả đã được sửa và có ca chống tái phát.

Cách tái hiện và nguyên nhân của cả 12 lỗi nằm trong [hồ sơ lỗi](docs/defects.md).

### Thư viện C# của học phần

Bộ test C# chỉ ra 11 lỗi trong thư viện được giao. Ví dụ, `Largest` luôn trả về 2147483647 và `IsLeapYear` xem năm 1900 là năm nhuận. Dự án có [bản viết lại](unit-tests/MethodLibrary.Corrected/CorrectedLibrary.cs) đúng với cả 135 ca.

<div align="center"><img src="docs/bieu-do/thu-vien.png" alt="Số ca đúng và sai của 13 hàm C#: bản gốc đúng 95 trên 135, bản viết lại đúng cả 135" width="100%"></div>

## Bên trong

### Một API cho cả hai môi trường

<div align="center"><img src="docs/so-do/kien-truc.svg" alt="Máy chủ cục bộ và hàm Netlify cùng gọi một API, một dịch vụ đơn hàng và các quy tắc trong src/domain" width="100%"></div>

Trình duyệt, máy chủ, hàm đám mây và các phòng kiểm thử dùng chung đúng một bộ quy tắc. Lý do và đánh đổi của từng quyết định nằm trong [tài liệu kiến trúc](docs/architecture.md).

### Mất phản hồi mà không mất đơn

<div align="center"><img src="docs/so-do/dat-don.svg" alt="Mất phản hồi 201, khách gửi lại cùng Idempotency-Key và nhận đúng đơn đã tạo" width="100%"></div>

### Các tuyến API

| Tuyến | Việc thực hiện | Web công khai |
|---|---|:---:|
| `GET /api/products` | Danh mục đồ uống | Có |
| `GET /api/promotions` | Các mã ưu đãi đang có | Có |
| `POST /api/orders` | Tạo đơn, cần tiêu đề `Idempotency-Key` | Có |
| `GET /api/orders/{id}` | Tra cứu đơn và hành trình | Có |
| `POST /api/orders/{id}/cancel` | Hủy đơn trong 30 giây đầu | Có |
| `GET /api/health` | Trạng thái máy chủ | Có |
| `GET /api/work`, `/api/load`, `/api/results` | Đo tải | Chỉ trên máy cục bộ |

Đặc tả đầy đủ nằm trong [openapi.yaml](docs/openapi.yaml).

### Quy tắc nghiệp vụ

Sáu hình dưới gọi thẳng các hàm trong `src/domain/` với nhiều giá trị quanh mỗi ngưỡng rồi vẽ lại câu trả lời:

<div align="center"><img src="docs/bieu-do/quy-tac.png" alt="Phí giao, mức giảm của MOC10, FREESHIP, CHIEU20, giới hạn số ly và thời hạn hủy đơn quanh các giá trị biên" width="100%"></div>

Bảng đầy đủ:

| Quy tắc | Giá trị |
|---|---|
| Size L | Cộng 10.000 đồng mỗi ly |
| Số lượng | 1 đến 10 ly cho mỗi tùy chọn, tối đa 50 dòng |
| Phí giao hàng | 15.000 đồng, miễn phí khi tiền hàng trước giảm từ 200.000 đồng |
| Nhận tại quầy | Không tính phí, không cần địa chỉ |
| `MOC10` | Giảm 10% tiền hàng, tối đa 30.000 đồng |
| `CHIEU20` | Giảm 20% Trà & Matcha từ 14:00 đến trước 17:00 giờ Việt Nam, tối đa 40.000 đồng |
| `FREESHIP` | Miễn phí giao hàng cho đơn từ 80.000 đồng |
| Hủy đơn | Trong 30 giây đầu, trước khi quầy bắt đầu pha chế |

Mỗi đơn dùng một mã. Các quy tắc nằm trong [`src/domain/`](moc-coffee-house/src/domain), dùng chung cho trình duyệt, máy chủ, hàm đám mây và bộ kiểm thử.

<div align="center"><img src="docs/so-do/vong-doi-don.svg" alt="Đơn đi từ Đã nhận, Đang pha chế, Đang giao tới Hoàn tất trong 180 giây, chỉ hủy được ở bước đầu" width="100%"></div>

### Quy trình tự động

<div align="center"><img src="docs/so-do/ci.svg" alt="Mỗi lần đẩy mã, CI chạy lint, unit, API, so khớp số liệu, E2E trên ba trình duyệt, Docker, unit test C# và notebook biểu đồ" width="100%"></div>

Số liệu trên trang này không nhập tay. Các công cụ đo ghi ra tệp, một lệnh gom lại, rồi trang Chất lượng và notebook biểu đồ cùng đọc từ đó:

<div align="center"><img src="docs/so-do/so-lieu.svg" alt="Năm công cụ đo ghi ra tệp, npm run quality gom vào quality.json, trang Chất lượng, notebook biểu đồ và CI cùng đọc" width="100%"></div>

Các biểu đồ vẽ bằng Matplotlib và seaborn trong [`docs/bieu-do/bieu-do.ipynb`](docs/bieu-do/bieu-do.ipynb). Phần mô phỏng mạng, ly nước và quy tắc giá không chép lại công thức mà gọi mã JavaScript của cửa hàng.

<div align="center"><img src="docs/images/notebook-truy-vet.png" alt="Notebook đang mở trong JupyterLab: mã vẽ ma trận truy vết và hình kết quả" width="100%"></div>

<div align="center"><img src="docs/images/notebook-tai.png" alt="Notebook đang mở trong JupyterLab: mã vẽ kết quả đo tải và hình kết quả" width="100%"></div>

CI chạy lại notebook sau mỗi lần đẩy mã và báo lỗi nếu hình cũ hơn số liệu đo. Cách chia tầng và kỹ thuật thiết kế ca nằm trong [chiến lược kiểm thử](docs/test-strategy.md).

## Hiệu năng

<div align="center"><img src="docs/bieu-do/lighthouse.png" alt="Điểm hiệu năng, tiếp cận, thực hành tốt và SEO của năm trang trên điện thoại và máy tính" width="100%"></div>

Cột Thực hành tốt dừng ở 93 vì Netlify chèn một đoạn mã nội tuyến vào trang và chính sách bảo mật nội dung của dự án chặn đoạn mã đó. Dự án giữ chính sách chặt thay vì nới ra để lấy đủ điểm.

Bản đầu của quầy pha 3D chỉ đạt 76 điểm hiệu năng trên điện thoại: máy đo không có bộ xử lý đồ họa nên CPU phải vẽ ly nước, và cả trang đứng chờ. Chuyển phần vẽ sang một Web Worker đưa điểm lên 99.

### Khi nhiều người cùng dùng

<div align="center"><img src="docs/bieu-do/tai.png" alt="Phân bố thời gian phản hồi, P50, P95 và thông lượng ở 1, 10 và 30 luồng" width="100%"></div>

Từ 10 lên 30 luồng, thông lượng giữ nguyên ở 315 yêu cầu/giây còn thời gian chờ tăng gần gấp ba. Tiến trình đã dùng hết công suất ở mức 10 luồng, thêm khách chỉ làm hàng đợi dài ra.

Một tiến trình riêng gửi 300 yêu cầu mỗi lượt tới một tác vụ CPU, lặp 3 lượt cho mỗi mức. Kết quả phản ánh một tác vụ trên máy cục bộ, không phải số khách thật.

| Luồng | Hợp lệ | Trung bình | P95 | Thông lượng |
|:---:|:---:|:---:|:---:|:---:|
| 1 | 900/900 | 9,3 ms | 10,6 ms | 106 yêu cầu/giây |
| 10 | 900/900 | 31,2 ms | 41,1 ms | 315 yêu cầu/giây |
| 30 | 900/900 | 90,4 ms | 107,1 ms | 315 yêu cầu/giây |

Số liệu của phiên bản 1.0 đo trên Windows vẫn nằm trong [`results/2026-10-30/load`](moc-coffee-house/results/2026-10-30/load).

## Chạy thử

Cần [Node.js 22](https://nodejs.org) trở lên. Bản chạy trên máy không dùng thư viện ngoài nên khởi động được ngay:

```bash
cd moc-coffee-house
npm start
```

Mở http://127.0.0.1:4181. Bản này có thêm phần đo tải ở `/lab`, vốn không mở trên web công khai.

### Bằng Docker

```bash
docker build -t moc-coffee-house moc-coffee-house
docker run --rm -p 127.0.0.1:4181:4181 moc-coffee-house
```

## Chạy kiểm thử

```bash
cd moc-coffee-house
npm ci
npx playwright install
```

| Lệnh | Việc thực hiện |
|---|---|
| `npm test` | Unit và API, xong trong vài giây |
| `npm run test:coverage` | Như trên, kèm độ phủ và ngưỡng 95% |
| `npm run test:e2e` | E2E trên Chromium, Firefox và WebKit |
| `npm run test:mutation` | Kiểm thử đột biến, mất khoảng 30 phút |
| `npm run load` | 9 lượt đo tải, ghi đè `results/load/load-series.json` |
| `npm run docs:catalog` | Chạy lại mọi ca và sinh ma trận truy vết |
| `npm run quality` | Gom số liệu đo cho trang Chất lượng |
| `npm run mutation-lab` | Dựng lại dữ liệu cho Phòng đột biến khi mã hoặc ca kiểm thử đổi |
| `npm run readme:charts` | Chạy lại notebook biểu đồ, cần Python và `pip install -r docs/bieu-do/requirements.txt` |
| `npm run lighthouse -- <địa chỉ>` | Đo Lighthouse 3 lần cho mỗi trang và lấy trung vị |
| `npm run smoke -- <địa chỉ>` | Kiểm tra nhanh một bản đang chạy |
| `npm run lint` | Kiểm tra mã bằng ESLint |

Unit test C# cần [.NET SDK 8](https://dotnet.microsoft.com/download), chạy từ thư mục gốc:

```bash
dotnet test unit-tests/MethodLibrary.Tests
```

## Cấu trúc

```text
.
├── .github/                      CI, kiểm tra web công khai, mẫu báo lỗi
├── moc-coffee-house/
│   ├── src/
│   │   ├── domain/               Giá, ưu đãi, trạng thái đơn, trò chơi,
│   │   │                         vật lý ly nước, mô phỏng mạng
│   │   ├── orders/               Đặt, tra, hủy đơn; kho bộ nhớ và Netlify Blobs
│   │   ├── api/                  API Request → Response dùng chung
│   │   ├── cloud/, http/, lab/   Vỏ đám mây, vỏ Node.js, bộ phát tải
│   │   └── app.mjs, server.mjs
│   ├── netlify/functions/        Hàm API và hàm dọn đơn mỗi giờ
│   ├── public/                   Sáu trang, bộ vẽ WebGL, service worker
│   ├── tests/                    unit, api, e2e, load
│   ├── evidence/, results/       Ảnh thực hành DevTools, dữ liệu đo gốc
│   └── scripts/                  Sinh truy vết, phòng đột biến, số liệu
├── unit-tests/
│   ├── lib/MethodLibrary.dll     Thư viện gốc của học phần
│   ├── MethodLibrary.Corrected/  Bản viết lại đúng đặc tả
│   └── MethodLibrary.Tests/      Mỗi hàm một tệp CSV, chạy trên cả hai bản
├── docs/                         Kiến trúc, chiến lược, truy vết, hồ sơ lỗi
│   ├── bieu-do/                  Notebook và các biểu đồ
│   └── so-do/                    Sơ đồ và tệp draw.io
└── reports/                      Hai báo cáo và slide
```

## Thực hành Chrome DevTools

Đề tài gốc của học phần là tìm hiểu Chrome DevTools. Các ảnh sau chụp ngày 30/10/2026 trên phiên bản 1.0; bộ ảnh đầy đủ nằm trong [`evidence/`](moc-coffee-house/evidence/2026-10-30).

<table>
  <tr>
    <td width="50%"><img src="moc-coffee-house/evidence/2026-10-30/22-elements.jpg" alt="Bảng Elements"><br><sub><b>Elements</b>: xem DOM, kiểu và mô hình hộp</sub></td>
    <td width="50%"><img src="moc-coffee-house/evidence/2026-10-30/23-sources.jpg" alt="Bảng Sources"><br><sub><b>Sources</b>: đọc mã và đặt điểm dừng</sub></td>
  </tr>
  <tr>
    <td><img src="moc-coffee-house/evidence/2026-10-30/10-timing.jpg" alt="Bảng Network, thẻ Timing"><br><sub><b>Network</b>: thời gian của yêu cầu tạo đơn</sub></td>
    <td><img src="moc-coffee-house/evidence/2026-10-30/25-performance-trace.jpg" alt="Bảng Performance"><br><sub><b>Performance</b>: ghi lại một lần tải trang</sub></td>
  </tr>
  <tr>
    <td><img src="moc-coffee-house/evidence/2026-10-30/28-recorder-result.jpg" alt="Bảng Recorder"><br><sub><b>Recorder</b>: ghi thao tác rồi phát lại</sub></td>
    <td><img src="moc-coffee-house/evidence/2026-10-30/31-load-dashboard.jpg" alt="Bảng kết quả đo tải trong Lab"><br><sub><b>Lab</b>: kết quả đo tải 1, 10 và 30 luồng</sub></td>
  </tr>
</table>

## Giới hạn

- WebKit của Playwright gần với Safari nhưng không phải Safari. Điện thoại thật chưa được kiểm tra.
- Ly nước 3D cần WebGL. Máy không có bộ xử lý đồ họa chỉ thấy một khung hình tĩnh, máy không có WebGL thấy ảnh chụp của món.
- axe-core chỉ phát hiện một phần vấn đề tiếp cận, chưa thay thế việc thử với trình đọc màn hình.
- Trang Chất lượng trên web công khai đang hiển thị lần đo ngay trước đó (440 ca). Netlify giới hạn số lần triển khai mỗi tháng nên số liệu trong README và trong kho mã mới hơn một bản.
- Đơn hàng chỉ là mô phỏng. Trên web công khai, đơn bị xóa sau 24 giờ; trên máy cục bộ, đơn mất khi máy chủ khởi động lại.

## Nguồn tài nguyên

- Font Be Vietnam Pro và Lora từ Google Fonts, giấy phép OFL kèm trong [`assets/`](moc-coffee-house/public/assets)
- Ảnh đồ uống là ảnh minh họa tạo bằng AI, xem [`credits.json`](moc-coffee-house/public/assets/credits.json)
- Phòng đột biến dùng bộ cấy của [Stryker Mutator](https://stryker-mutator.io), giấy phép Apache-2.0
- `MethodLibrary.dll` do học phần cung cấp để làm bài tập
