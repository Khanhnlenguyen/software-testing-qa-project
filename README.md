<div align="center">

<img src="docs/images/home.jpg" alt="Trang chủ Mộc Coffee House" width="100%">

# Mộc Coffee House: Dự án kiểm thử phần mềm

**Một website đặt đồ uống, được kiểm thử từ công thức tính giá đến lúc mất mạng giữa chừng**

[![CI](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)
![Node.js 22](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33)
![.NET 8](https://img.shields.io/badge/.NET-8-512BD4?logo=dotnet&logoColor=white)
![Độ phủ 99,6%](https://img.shields.io/badge/%C4%90%E1%BB%99_ph%E1%BB%A7-99%2C6%25-2E7D32)
![Điểm đột biến 98,2%](https://img.shields.io/badge/%C4%90i%E1%BB%83m_%C4%91%E1%BB%99t_bi%E1%BA%BFn-98%2C2%25-2E7D32)
![WCAG 2.2 AA](https://img.shields.io/badge/axe--core-WCAG_2.2_AA-005A9C)

Dự án cá nhân của **Nguyễn Lê Nguyên Khánh**<br>
Học phần Đảm bảo chất lượng và Kiểm thử phần mềm, Trường Đại học Công nghiệp TP. Hồ Chí Minh

[Chạy thử](#chạy-thử) · [Kết quả](#kết-quả) · [Lỗi tìm được](#lỗi-tìm-được) · [Kiến trúc](docs/architecture.md) · [Chiến lược kiểm thử](docs/test-strategy.md) · [Báo cáo](#báo-cáo)

</div>

---

## Dự án làm gì

Một đơn hàng có thể hiển thị đúng trên màn hình mà vẫn sai ở máy chủ. Khách cũng có thể bị tính tiền hai lần chỉ vì mạng rớt đúng lúc. Dự án xây một cửa hàng nhỏ có đủ những tình huống đó, rồi kiểm thử nó ở nhiều tầng.

| Phần | Nội dung |
|---|---|
| [`moc-coffee-house/`](moc-coffee-house) | Website, API, 168 ca kiểm thử tự động và bộ đo tải |
| [`unit-tests/`](unit-tests) | 139 test C# hướng dữ liệu cho thư viện `MethodLibrary` |
| [`docs/`](docs) | Chiến lược, kiến trúc, đặc tả OpenAPI, hồ sơ lỗi, ma trận truy vết |
| [`reports/`](reports) | Hai báo cáo và slide |

<table>
  <tr>
    <td width="50%"><img src="docs/images/menu.jpg" alt="Thực đơn"><br><sub><b>Thực đơn</b>: tìm không dấu, lọc, sắp xếp, lưu món</sub></td>
    <td width="50%"><img src="docs/images/cart.jpg" alt="Giỏ hàng"><br><sub><b>Giỏ hàng</b>: ưu đãi, phí giao và ngưỡng miễn phí</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/images/lab.jpg" alt="DevTools Lab"><br><sub><b>DevTools Lab</b>: khu vực thực hành Chrome DevTools và đo tải tại <code>/lab</code></sub></td>
  </tr>
</table>

## Kết quả

| Bộ kiểm thử | Kết quả |
|---|---|
| Unit và API | **137/137 ca đạt** |
| E2E trên desktop, Pixel 7 mô phỏng và khổ 320 px | **31 ca, 93/93 lượt đạt** |
| Khả năng tiếp cận | **0 vi phạm** WCAG 2.2 AA do axe-core phát hiện |
| Độ phủ mã máy chủ | **99,6%** dòng, 97,3% nhánh, 100% hàm |
| Kiểm thử đột biến | **98,2%** đột biến bị phát hiện (336/342) |
| Unit test C# | **139/139 đạt**, trong đó 40 test ghi nhận lỗi của thư viện |

Số liệu đo ngày 23/12/2026. Mỗi ca kiểm thử web gắn với một trong 12 yêu cầu trong [ma trận truy vết](docs/traceability.md), được sinh tự động từ kết quả chạy.

### Ba ca đáng xem

- **Mất mạng sau khi đơn đã tạo** (`E207`): test để máy chủ tạo đơn rồi cắt phản hồi. Khách nhấn gửi lại và nhận đúng đơn cũ, không có đơn thứ hai.
- **500 giỏ hàng ngẫu nhiên** (`PB01` – `PB05`): thay vì vài ví dụ chọn sẵn, test kiểm tra những điều phải luôn đúng, như giảm giá không bao giờ vượt 10%.
- **Kiểm thử chính bộ test**: Stryker cố ý sửa sai mã nghiệp vụ. Lần đầu có 24 chỗ sửa sai không bị phát hiện, nhờ đó 5 ca mới được thêm và nhiều ca cũ được siết chặt.

## Lỗi tìm được

Bộ kiểm thử mới tìm ra 7 lỗi mà 70 ca của phiên bản đầu bỏ sót. Tất cả đã được sửa và có ca chống tái phát.

| Mã | Mức độ | Lỗi |
|---|---|---|
| BUG-02 | Nghiêm trọng | Một yêu cầu `GET //` làm máy chủ dừng hẳn |
| BUG-03 | Cao | Tách một món thành hai dòng để mua 20 ly, vượt giới hạn 10 |
| BUG-04 | Trung bình | Đơn được tạo với tên khách là `[object Object]` |
| BUG-05 | Trung bình | Món thứ 51 làm giỏ hàng ngừng cập nhật |
| BUG-06 | Trung bình | 14 kiểu chữ quá mờ so với chuẩn WCAG |
| BUG-07 | Thấp | Thiếu tiêu đề bảo mật, trả sai mã trạng thái HTTP |
| BUG-08 | Thấp | API đo tải đọc nội dung không giới hạn |

Bộ test C# còn chỉ ra 11 lỗi trong thư viện của học phần. Ví dụ, `Largest` luôn trả về 2147483647 và `IsLeapYear` xem năm 1900 là năm nhuận. Cách tái hiện và nguyên nhân từng lỗi nằm trong [hồ sơ lỗi](docs/defects.md).

## Chạy thử

Cần [Node.js 22](https://nodejs.org) trở lên. Website không dùng thư viện ngoài nên chạy được ngay:

```bash
cd moc-coffee-house
npm start
```

Mở http://127.0.0.1:4181 để đặt món hoặc http://127.0.0.1:4181/lab để vào khu vực thực hành.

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
npx playwright install chromium
```

| Lệnh | Việc thực hiện |
|---|---|
| `npm test` | Unit và API |
| `npm run test:coverage` | Như trên, kèm độ phủ và ngưỡng 95% |
| `npm run test:e2e` | E2E trên 3 cấu hình màn hình |
| `npm run test:mutation` | Kiểm thử đột biến, mất vài phút |
| `npm run load` | 9 lượt đo tải, ghi đè `results/load/load-series.json` |
| `npm run docs:catalog` | Chạy lại mọi ca và sinh ma trận truy vết |
| `npm run lint` | Kiểm tra mã bằng ESLint |

Unit test C# cần [.NET SDK 8](https://dotnet.microsoft.com/download), chạy từ thư mục gốc:

```bash
dotnet test unit-tests/MethodLibrary.Tests
```

## Quy tắc nghiệp vụ

| Quy tắc | Giá trị |
|---|---|
| Size L | Cộng 10.000 đồng |
| Số lượng | 1 đến 10 ly cho mỗi tùy chọn, tối đa 50 dòng |
| Mã `MOC10` | Giảm 10% tiền hàng, tối đa 30.000 đồng |
| Phí giao hàng | 15.000 đồng, miễn phí khi tiền hàng trước giảm từ 200.000 đồng |
| Nhận tại quầy | Không tính phí, không cần địa chỉ |

Các giá trị này nằm trong một tệp duy nhất, [`rules.mjs`](moc-coffee-house/src/domain/rules.mjs), dùng chung cho trình duyệt, máy chủ và bộ kiểm thử.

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
├── .github/workflows/ci.yml      Kiểm tra tự động mỗi lần đẩy mã
├── moc-coffee-house/
│   ├── src/
│   │   ├── domain/               Quy tắc giá, giỏ hàng, xác thực, tìm kiếm
│   │   ├── orders/               Tạo đơn và chống trùng
│   │   ├── http/                 Đọc nội dung, tiêu đề bảo mật, tệp tĩnh
│   │   ├── load/                 Bộ phát tải
│   │   └── app.mjs, server.mjs
│   ├── public/                   Giao diện cửa hàng và Lab
│   ├── tests/                    unit, api, e2e, load
│   ├── evidence/                 Ảnh thực hành Chrome DevTools
│   └── results/                  Dữ liệu đo gốc
├── unit-tests/
│   ├── lib/MethodLibrary.dll
│   └── MethodLibrary.Tests/      Mỗi hàm một tệp CSV
├── docs/
└── reports/
```

## Báo cáo

| Tài liệu | Tệp |
|---|---|
| Tìm hiểu công cụ kiểm thử Chrome DevTools | [PDF](reports/Bao-cao-Chrome-DevTools.pdf) · [Word](reports/Bao-cao-Chrome-DevTools.docx) |
| Testing Mobile Web Applications | [PDF](reports/Bao-cao-Testing-Mobile-Web-Applications.pdf) · [Word](reports/Bao-cao-Testing-Mobile-Web-Applications.docx) |
| Slide Chrome DevTools | [PDF](reports/Slide-Chrome-DevTools.pdf) · [PowerPoint](reports/Slide-Chrome-DevTools.pptx) |

Đây là phiên bản cá nhân, biên tập tháng 12/2026. Bản nộp cho học phần vào tháng 11/2026 đứng tên Nhóm 9.

## Giới hạn

- E2E chạy trên Chromium. Firefox, Safari và điện thoại thật chưa được kiểm tra.
- axe-core chỉ phát hiện một phần vấn đề tiếp cận, chưa thay thế việc thử với trình đọc màn hình.
- Đơn hàng nằm trong bộ nhớ và mất khi máy chủ khởi động lại. Không có thanh toán hay giao hàng thật.

## Nguồn tài nguyên

- Font Be Vietnam Pro và Lora từ Google Fonts, giấy phép OFL kèm trong [`assets/`](moc-coffee-house/public/assets)
- Ảnh đồ uống là ảnh minh họa tạo bằng AI, xem [`credits.json`](moc-coffee-house/public/assets/credits.json)
- `MethodLibrary.dll` do học phần cung cấp để làm bài tập
