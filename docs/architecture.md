# Kiến trúc

```mermaid
flowchart LR
    subgraph Browser[Trình duyệt]
        Store[store.js]
        Lab[lab.js]
    end
    subgraph Domain[src/domain, dùng chung]
        Rules[rules.mjs]
        Logic[shop-logic.mjs]
        Search[product-search.mjs]
    end
    subgraph Server[Máy chủ Node.js]
        App[app.mjs]
        Http[http/*]
        Orders[orders/order-service.mjs]
        Load[load/load-runner.mjs]
    end
    Worker[load-worker.mjs<br/>tiến trình con]
    Store --> Logic & Search
    Store -->|HTTP| App
    Lab -->|HTTP| App
    App --> Http & Orders & Load
    Orders --> Logic
    Logic --> Rules
    Load -->|fork| Worker
    Worker -->|HTTP| App
```

## Các quyết định chính

| Quyết định | Lý do | Đánh đổi |
|---|---|---|
| Quy tắc nghiệp vụ là hàm thuần trong `src/domain` | Trình duyệt và máy chủ dùng cùng một công thức; kiểm thử không cần HTTP | Trình duyệt tải thêm 3 tệp nhỏ |
| Máy chủ luôn tính lại giá | Số tiền do trình duyệt gửi lên không đáng tin | Tính toán hai lần |
| Bắt buộc `Idempotency-Key` khi tạo đơn | Mất phản hồi rồi gửi lại không tạo đơn thứ hai | Khách gọi API phải tự sinh khóa |
| `createApp()` không tự mở cổng | Mỗi bộ kiểm thử có máy chủ riêng, chạy song song được | Cần tệp `server.mjs` để khởi động |
| Tệp tĩnh theo danh sách cho phép | Không có đường dẫn nào chạm tới tệp ngoài danh sách | Thêm trang mới phải khai báo |
| Bộ phát tải chạy ở tiến trình con | Việc đo không chiếm luồng của máy chủ | Kết quả vẫn chịu ảnh hưởng vì chung một máy |
| Không dùng thư viện khi vận hành | Chạy được ngay sau khi tải mã nguồn | Tự viết phần định tuyến và phục vụ tệp |

## Luồng tạo đơn

```mermaid
sequenceDiagram
    actor U as Khách
    participant W as Trình duyệt
    participant S as Máy chủ
    U->>W: Xác nhận đơn
    W->>S: POST /api/orders, Idempotency-Key K
    S->>S: Xác thực, tính lại giá, lưu theo khóa K
    S--xW: 201 nhưng mất kết nối
    W-->>U: Chưa nhận được xác nhận
    U->>W: Gửi lại
    W->>S: POST /api/orders, vẫn khóa K
    S-->>W: 200, đúng đơn đã tạo
    W-->>U: Đặt món thành công
```

Đặc tả đầy đủ của API nằm trong [openapi.yaml](openapi.yaml).
