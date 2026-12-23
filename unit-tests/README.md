# Unit test cho MethodLibrary

`MethodLibrary.dll` là thư viện biên dịch sẵn của học phần, không kèm mã nguồn. Bộ test kiểm tra 13 hàm của thư viện theo đặc tả trong đề bài.

```bash
dotnet test MethodLibrary.Tests
```

## Cách tổ chức

Mỗi hàm có một tệp CSV trong `MethodLibrary.Tests/Data`. Thêm ca mới chỉ cần thêm một dòng:

```csv
Id,a,Expected,Defect,Technique
LG01,EMPTY,2147483647,,Mảng rỗng
LG05,7|-2|19|4|11,19,LIB-11,Lớn nhất ở giữa
```

- `Expected` luôn là kết quả theo đặc tả, kể cả khi thư viện trả về sai.
- `Defect` để trống nếu thư viện đúng. Nếu có mã lỗi, test yêu cầu lỗi vẫn tái hiện. Khi thư viện được sửa, test sẽ báo để gỡ mã.
- `EMPTY` là chuỗi hoặc mảng rỗng, `NULL` là tham chiếu null, `throws X` là ngoại lệ X.

`OracleTests.cs` so 4 hàm với cách tính độc lập, trên toàn miền giá trị hoặc trên hàng nghìn dữ liệu ngẫu nhiên.

## Kết quả

| Nhóm | Số test |
|---|:---:|
| Dữ liệu CSV, thư viện đúng đặc tả | 95 |
| Dữ liệu CSV, gắn mã lỗi | 40 |
| So với cách tính độc lập | 4 |

11 lỗi của thư viện được mô tả trong [hồ sơ lỗi](../docs/defects.md#thư-viện-methodlibrary).
