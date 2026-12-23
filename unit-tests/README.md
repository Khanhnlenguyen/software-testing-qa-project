# Unit test cho MethodLibrary

`MethodLibrary.dll` là thư viện biên dịch sẵn của học phần, không kèm mã nguồn. Bộ test kiểm tra 13 hàm của thư viện theo đặc tả trong đề bài, rồi chạy đúng bộ dữ liệu đó trên một bản viết lại.

```bash
dotnet test MethodLibrary.Tests
```

| Thư mục | Nội dung |
|---|---|
| `lib/` | Thư viện gốc, giữ nguyên |
| `MethodLibrary.Corrected/` | Bản viết lại, sửa cả 11 lỗi của bản gốc |
| `MethodLibrary.Tests/` | Dữ liệu CSV và mã kiểm thử dùng chung cho hai bản |

## Cách tổ chức

Mỗi hàm có một tệp CSV trong `MethodLibrary.Tests/Data`. Thêm ca mới chỉ cần thêm một dòng:

```csv
Id,a,Expected,Defect,Technique
LG01,EMPTY,2147483647,,Mảng rỗng
LG05,7|-2|19|4|11,19,LIB-11,Lớn nhất ở giữa
```

- `Expected` luôn là kết quả theo đặc tả, kể cả khi thư viện gốc trả về sai.
- `Defect` để trống nếu thư viện gốc đúng. Nếu có mã lỗi, test trên bản gốc yêu cầu lỗi vẫn tái hiện, còn test trên bản viết lại yêu cầu kết quả đúng.
- `EMPTY` là chuỗi hoặc mảng rỗng, `NULL` là tham chiếu null, `throws X` là ngoại lệ X.
- Dòng thừa cột hoặc có mã lỗi sai mẫu làm cả hàm báo lỗi, không bị bỏ qua.

`OracleTests.cs` so 4 hàm với cách tính độc lập, trên toàn miền giá trị hoặc trên hàng nghìn dữ liệu ngẫu nhiên.

## Kết quả

| Nhóm | Bản gốc | Bản viết lại |
|---|:---:|:---:|
| Dữ liệu CSV, đúng đặc tả | 95 | 135 |
| Dữ liệu CSV, sai đặc tả | 40 | 0 |
| So với cách tính độc lập | 4 | 4 |

Tổng cộng 278 test, đều đạt. 11 lỗi của bản gốc được mô tả trong [hồ sơ lỗi](../docs/defects.md#thư-viện-methodlibrary).
