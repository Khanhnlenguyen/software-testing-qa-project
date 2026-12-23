<div align="center">

<img src="docs/images/home.jpg" alt="Trang chủ Mộc Coffee House" width="100%">

# Mộc Coffee House: Dự án kiểm thử phần mềm

**Một website đặt đồ uống, một trò chơi săn lỗi và một bảng điều khiển chất lượng, được kiểm thử từ công thức tính giá đến lúc mất mạng giữa chừng**

### [Mở web chạy thật →](https://moc-coffee-house-qa.netlify.app)

[![CI](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)
[![Netlify](https://img.shields.io/badge/Netlify-%C4%91ang_ch%E1%BA%A1y-00C7B7?logo=netlify&logoColor=white)](https://moc-coffee-house-qa.netlify.app)
![Playwright](https://img.shields.io/badge/Playwright-Chromium_%C2%B7_Firefox_%C2%B7_WebKit-2EAD33)
![.NET 8](https://img.shields.io/badge/.NET-8-512BD4?logo=dotnet&logoColor=white)
![Độ phủ](https://img.shields.io/badge/%C4%90%E1%BB%99_ph%E1%BB%A7-99%2C7%25-2E7D32)
![Điểm đột biến](https://img.shields.io/badge/%C4%90i%E1%BB%83m_%C4%91%E1%BB%99t_bi%E1%BA%BFn-99%2C4%25-2E7D32)
![WCAG 2.2 AA](https://img.shields.io/badge/axe--core-WCAG_2.2_AA-005A9C)

Dự án cá nhân của **Nguyễn Lê Nguyên Khánh**<br>
Học phần Đảm bảo chất lượng và Kiểm thử phần mềm, Trường Đại học Công nghiệp TP. Hồ Chí Minh

[English](README.en.md) · [Kết quả](#kết-quả) · [Lỗi tìm được](#lỗi-tìm-được) · [Chạy thử](#chạy-thử) · [Kiến trúc](docs/architecture.md) · [Chiến lược kiểm thử](docs/test-strategy.md) · [Báo cáo](#báo-cáo)

</div>

---

## Dự án làm gì

Một đơn hàng có thể hiển thị đúng trên màn hình mà vẫn sai ở máy chủ. Khách cũng có thể bị tính tiền hai lần chỉ vì mạng rớt đúng lúc. Dự án xây một cửa hàng nhỏ có đủ những tình huống đó, kiểm thử nó ở nhiều tầng, rồi đưa lên Internet cùng toàn bộ số liệu kiểm thử.

| Khu vực trên web | Có gì |
|---|---|
| [Cửa hàng](https://moc-coffee-house-qa.netlify.app) | Đặt món, ba mã ưu đãi, theo dõi và hủy đơn, cài như ứng dụng, dùng được khi mất mạng |
| [Săn lỗi](https://moc-coffee-house-qa.netlify.app/san-loi) | Trò chơi 10 màn luyện thiết kế ca kiểm thử, có 33 lỗi để sưu tầm |
| [Chất lượng](https://moc-coffee-house-qa.netlify.app/chat-luong) | Độ phủ, đột biến, tải, truy vết và tra cứu từng ca, vẽ từ số liệu đo thật |
| [DevTools Lab](https://moc-coffee-house-qa.netlify.app/lab) | Khu vực thực hành Chrome DevTools |

<div align="center">
<img src="docs/images/san-loi.gif" alt="Chơi một màn của trò Săn lỗi" width="88%">
<br><sub><b>Săn lỗi</b>: đọc đặc tả, chọn đầu vào, nói trước kết quả đúng rồi chạy. Lỗi lộ ra khi chương trình trả lời khác bạn.</sub>
</div>

<br>

<table>
  <tr>
    <td width="50%"><img src="docs/images/quality.jpg" alt="Bảng điều khiển chất lượng"><br><sub><b>Chất lượng</b>: nhấn một ô truy vết để xem đúng các ca đó</sub></td>
    <td width="50%"><img src="docs/images/library.jpg" alt="Thư viện C# trước và sau khi sửa"><br><sub><b>Thư viện C#</b>: 40 ca sai của bản gốc, mỗi ô là một ca</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/tracking.jpg" alt="Theo dõi đơn hàng"><br><sub><b>Theo dõi đơn</b>: trạng thái tự chuyển, hủy được trước khi pha chế</sub></td>
    <td><img src="docs/images/cart.jpg" alt="Giỏ hàng"><br><sub><b>Giỏ hàng</b>: tự gợi ý mã tiết kiệm nhất cho giỏ hiện tại</sub></td>
  </tr>
</table>

## Kết quả

| Bộ kiểm thử | Kết quả |
|---|---|
| Unit và API | **263/263 ca đạt** |
| E2E trên 6 cấu hình, 3 nhân trình duyệt | **66 ca, 242/242 lượt đạt** |
| Khả năng tiếp cận | **0 vi phạm** WCAG 2.2 AA do axe-core phát hiện |
| Độ phủ mã máy chủ | **99,7%** dòng, 98,8% nhánh, 99,3% hàm |
| Kiểm thử đột biến | **99,4%** đột biến bị phát hiện (778/783) |
| Unit test C# | **278/278 đạt**, cùng một bộ dữ liệu trên bản gốc và bản viết lại |

Số liệu đo ngày 24/12/2026. Mỗi ca kiểm thử web gắn với một trong 17 yêu cầu trong [ma trận truy vết](docs/traceability.md), được sinh tự động từ kết quả chạy.

### Bốn ca đáng xem

- **Mất mạng sau khi đơn đã tạo** (`E207`): test để máy chủ tạo đơn rồi cắt phản hồi. Khách nhấn gửi lại và nhận đúng đơn cũ, không có đơn thứ hai.
- **Hai môi trường, một câu trả lời** (`CL06`): cùng 11 yêu cầu được gửi tới máy chủ cục bộ và API đám mây, từng phản hồi phải giống hệt nhau.
- **2.544 tổ hợp giá** (`PM21`): mọi tổ hợp mã, giờ, hình thức nhận và giỏ hàng được so với một cách tính viết độc lập.
- **Kiểm thử chính trò chơi** (`BH01` – `BH03`): bộ ca mẫu của mỗi màn phải bắt được mọi biến thể lỗi, không có ca thừa, và đầu vào điền sẵn không được làm lộ đáp án.

## Lỗi tìm được

| Mã | Mức độ | Lỗi | Kỹ thuật tìm ra |
|---|---|---|---|
| BUG-02 | Nghiêm trọng | Một yêu cầu `GET //` làm máy chủ dừng hẳn | Đầu vào bất thường |
| BUG-03 | Cao | Tách một món thành hai dòng để mua 20 ly, vượt giới hạn 10 | Giá trị biên |
| BUG-04 | Trung bình | Đơn được tạo với tên khách là `[object Object]` | Đầu vào bất thường |
| BUG-05 | Trung bình | Món thứ 51 làm giỏ hàng ngừng cập nhật | Giá trị biên |
| BUG-06 | Trung bình | 14 kiểu chữ quá mờ so với chuẩn WCAG | Quét khả năng tiếp cận |
| BUG-09 | Trung bình | Một ca C# luôn đạt mà không kiểm tra gì | Chạy chéo hai bản cài đặt |

7 lỗi từ BUG-02 đến BUG-08 đã lọt qua toàn bộ 70 ca của phiên bản đầu. Tất cả đã được sửa và có ca chống tái phát.

Bộ test C# còn chỉ ra 11 lỗi trong thư viện của học phần. Ví dụ, `Largest` luôn trả về 2147483647 và `IsLeapYear` xem năm 1900 là năm nhuận. Dự án có [bản viết lại](unit-tests/MethodLibrary.Corrected/CorrectedLibrary.cs) đúng với cả 135 ca. Cách tái hiện và nguyên nhân từng lỗi nằm trong [hồ sơ lỗi](docs/defects.md).

## Chạy thử

Cần [Node.js 22](https://nodejs.org) trở lên. Bản chạy trên máy không dùng thư viện ngoài nên khởi động được ngay:

```bash
cd moc-coffee-house
npm start
```

Mở http://127.0.0.1:4181. Bản này có thêm phần đo tải ở `/lab`, vốn không mở trên web công khai.

<details>
<summary>Chạy bằng Docker</summary>

```bash
docker build -t moc-coffee-house moc-coffee-house
docker run --rm -p 127.0.0.1:4181:4181 moc-coffee-house
```

</details>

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
| `npm run test:mutation` | Kiểm thử đột biến, mất khoảng 15 phút |
| `npm run load` | 9 lượt đo tải, ghi đè `results/load/load-series.json` |
| `npm run docs:catalog` | Chạy lại mọi ca và sinh ma trận truy vết |
| `npm run quality` | Gom số liệu đo cho trang Chất lượng |
| `npm run smoke -- <địa chỉ>` | Kiểm tra nhanh một bản đang chạy |
| `npm run lint` | Kiểm tra mã bằng ESLint |

Unit test C# cần [.NET SDK 8](https://dotnet.microsoft.com/download), chạy từ thư mục gốc:

```bash
dotnet test unit-tests/MethodLibrary.Tests
```

## Quy tắc nghiệp vụ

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

## Đo tải

Một tiến trình riêng gửi 300 yêu cầu mỗi lượt tới một tác vụ CPU, lặp 3 lượt cho mỗi mức.

| Luồng | Hợp lệ | Trung bình | P95 | Thông lượng |
|:---:|:---:|:---:|:---:|:---:|
| 1 | 900/900 | 12,7 ms | 18,7 ms | 78 req/s |
| 10 | 900/900 | 33,0 ms | 44,2 ms | 297 req/s |
| 30 | 900/900 | 80,6 ms | 119,7 ms | 355 req/s |

Từ 10 lên 30 luồng, thông lượng chỉ tăng khoảng 20% trong khi thời gian chờ tăng 2,4 lần. Đo ngày 30/10/2026 trên phiên bản 1.0, máy Intel Core i5-12500H, Windows 11. Kết quả phản ánh một tác vụ trên máy cục bộ, không phải số khách thật.

## Cấu trúc

```text
.
├── .github/                      CI, kiểm tra web công khai, mẫu báo lỗi
├── moc-coffee-house/
│   ├── src/
│   │   ├── domain/               Giá, ưu đãi, trạng thái đơn, dữ liệu trò chơi
│   │   ├── orders/               Đặt, tra, hủy đơn; kho bộ nhớ và kho Netlify Blobs
│   │   ├── api/                  API Request → Response dùng chung
│   │   ├── cloud/, http/, lab/   Lớp vỏ đám mây, lớp vỏ Node.js, bộ phát tải
│   │   └── app.mjs, server.mjs
│   ├── netlify/functions/        Hàm API và hàm dọn đơn mỗi giờ
│   ├── public/                   Bốn trang, service worker, số liệu đo
│   ├── tests/                    unit, api, e2e, load
│   ├── evidence/, results/       Ảnh thực hành DevTools và dữ liệu đo gốc
│   └── scripts/                  Sinh ma trận truy vết, gom số liệu, dựng và kiểm tra web
├── unit-tests/
│   ├── lib/MethodLibrary.dll     Thư viện gốc của học phần
│   ├── MethodLibrary.Corrected/  Bản viết lại đúng đặc tả
│   └── MethodLibrary.Tests/      Mỗi hàm một tệp CSV, chạy trên cả hai bản
├── docs/
└── reports/
```

## Báo cáo

| Tài liệu | Tệp |
|---|---|
| Tìm hiểu công cụ kiểm thử Chrome DevTools | [PDF](reports/Bao-cao-Chrome-DevTools.pdf) · [Word](reports/Bao-cao-Chrome-DevTools.docx) |
| Testing Mobile Web Applications | [PDF](reports/Bao-cao-Testing-Mobile-Web-Applications.pdf) · [Word](reports/Bao-cao-Testing-Mobile-Web-Applications.docx) |
| Slide Chrome DevTools | [PDF](reports/Slide-Chrome-DevTools.pdf) · [PowerPoint](reports/Slide-Chrome-DevTools.pptx) |

Đây là phiên bản cá nhân, biên tập tháng 12/2026. Bản nộp cho học phần vào tháng 11/2026 đứng tên Nhóm 9. Phụ lục A và B của báo cáo Chrome DevTools trình bày hai đợt nâng cấp dự án.

## Giới hạn

- WebKit của Playwright gần với Safari nhưng không phải Safari. Điện thoại thật chưa được kiểm tra.
- axe-core chỉ phát hiện một phần vấn đề tiếp cận, chưa thay thế việc thử với trình đọc màn hình.
- Đơn hàng chỉ là mô phỏng. Trên web công khai, đơn bị xóa sau 24 giờ; trên máy cục bộ, đơn mất khi máy chủ khởi động lại.

## Nguồn tài nguyên

- Font Be Vietnam Pro và Lora từ Google Fonts, giấy phép OFL kèm trong [`assets/`](moc-coffee-house/public/assets)
- Ảnh đồ uống là ảnh minh họa tạo bằng AI, xem [`credits.json`](moc-coffee-house/public/assets/credits.json)
- `MethodLibrary.dll` do học phần cung cấp để làm bài tập
