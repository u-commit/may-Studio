# MÂY Studio API trên Windows

Backend dùng Node.js 22.16 trở lên, Express 5 và mssql với driver tedious. Chạy các lệnh dưới đây từ thư mục `server`. Cần ODBC sqlcmd trên PATH cho bước tạo DB bằng Windows Authentication.

## 1. Chuẩn bị SQL Server

1. Trong SSMS, kết nối `LAPTOP-G5O79VR4\SQLEXPRESS` bằng Windows Authentication với quyền tạo DB và login. Vào **Properties → Security → SQL Server and Windows Authentication mode** để bật Mixed Mode.
2. Mở SQL Server Configuration Manager → SQL Server Network Configuration → Protocols for SQLEXPRESS. Bật TCP/IP. Nếu Listen All là Yes, vào **TCP/IP → Properties → IP Addresses → IPAll**, xóa cả số 0 trong TCP Dynamic Ports và đặt TCP Port là **14330**. Với Listen All là No, cấu hình từng IP cần dùng. Cổng mặc định 1433 chỉ dùng khi instance thực sự lắng nghe ở đó và đã đổi DB_PORT tương ứng.
3. Trong SQL Server Services, restart **SQL Server (SQLEXPRESS)** để áp dụng cả hai thay đổi. Nếu SQL Server Agent của instance này đang chạy, kiểm tra các job, dừng Agent trước và bật lại sau. Chạy Configuration Manager với quyền quản trị. Không cần mở firewall cho kết nối local.
4. Chạy lệnh bên dưới. Kết quả cần có đúng instance, `windows_only = 0` và cổng 14330. Khi dùng TCP cố định, cấu hình Node là host và port riêng, không ghép thêm tên instance vào DB_SERVER. SQL Server Browser không cần thiết.

```powershell
sqlcmd -S tcp:localhost,14330 -E -C -I -b -f 65001 -W -Q "SELECT @@SERVERNAME AS instance, CONVERT(INT,SERVERPROPERTY('IsIntegratedSecurityOnly')) AS windows_only, CONNECTIONPROPERTY('local_tcp_port') AS port"
```

## 2. Tạo DB và login một lần

```powershell
npm ci
if (-not (Test-Path -LiteralPath .env)) { Copy-Item -LiteralPath .env.example -Destination .env }
```

Điền `DB_PASSWORD` trong `server/.env` bằng mật khẩu mạnh phù hợp chính sách Windows. Bọc giá trị trong dấu nháy nếu có ký tự #. Dùng một dòng và tránh chuỗi mở biến SQLCMD `$(`. Git bỏ qua file này. Giữ `DB_USER=maystudio_app`, `DB_NAME=MayStudio`, `DB_SERVER=localhost`, `DB_PORT=14330`. Mật khẩu login SQL khác mật khẩu người dùng website.

```powershell
npm run db:provision
```

Lệnh dùng Windows Authentication qua shared memory tới `lpc:LAPTOP-G5O79VR4\SQLEXPRESS` trên chính máy này. Script gọi `sqlcmd -E -C -b -I -f 65001` cho từng file theo thứ tự, dừng khi có lỗi.

| File | Tác dụng |
| --- | --- |
| [00_create_db_login.sql](database/00_create_db_login.sql) | Tạo DB, login SQL và user nếu thiếu. Chạy qua lệnh trên để SQLCMD nhận biến từ môi trường của tiến trình con. Không lưu mật khẩu vào SQL hay đối số dòng lệnh. |
| [01_schema.sql](database/01_schema.sql) | Tạo 22 bảng, khóa, CHECK, index và cấp SELECT, INSERT, UPDATE, DELETE trên các bảng ứng dụng. |
| [02_shipper_accounts.sql](database/02_shipper_accounts.sql) | Bổ sung phai_doi_mat_khau, mã nhân viên giao hàng duy nhất, sequence từ 1000 và quyền UPDATE sequence cho ứng dụng. Không đặt lại số khi chạy lại. |

Nếu DB_PASSWORD trống, lệnh vẫn tạo DB và bảng, báo thiếu login rồi trả mã lỗi. Điền mật khẩu và chạy lại. Lệnh không đổi mật khẩu login đã có. Có thể chạy riêng hai file sau trong SSMS bằng Windows Authentication. Lệnh provision không seed hoặc reset dữ liệu.

Các bảng, cột và tham số truy vấn dùng tiếng Việt không dấu. Ví dụ, `dbo.nguoi_dung.ma_nguoi_dung` là khóa chính và `dbo.bien_the_san_pham.ton_kho` là số lượng còn lại. Các đường dẫn JSON của OPENJSON giữ nguyên tên trường nguồn. Sequence cấp mã nhân viên giao hàng vẫn là `dbo.shipper_code_seq`.

## 3. Seed, import và kiểm tra

```powershell
npm run db:setup
npm run db:import-products -- --preview
npm run db:import-products
npm start
```

Mở [health](http://localhost:3000/api/v1/health) hoặc chạy `Invoke-RestMethod http://localhost:3000/api/v1/health` từ cửa sổ PowerShell khác. HTTP 200 cùng `database: connected` nghĩa là SELECT 1 qua pool thành công. HTTP 503 nghĩa là kết nối chưa sẵn sàng. Đổi .env xong cần khởi động lại Node.

Seed và import chạy bằng login ứng dụng. [02_seed.sql](database/02_seed.sql) nhận hash bcrypt và địa giới từ script Node. Chạy lại không ghi đè mật khẩu, trạng thái tài khoản hay thông tin sản phẩm hiện có. Seed gồm admin@gmail.com, shipper@gmail.com (SP-0217) với mật khẩu demo `123456`, và demo@shop.vn với `Demo1234` cùng hai địa chỉ. Đây là dữ liệu phát triển local.

Import đọc GET /product?sortType=0 của OnRender, dùng normalizeProductList, giữ _id, type, material và ảnh, nhân giá nguồn với 1.000 để lấy VND. Tồn kho lấy từ size.amount. Nếu chỉ có tên size thì tồn kho bằng 0. Màu thiếu dùng “Chưa xác định”, nhà sản xuất thiếu để trống. ID đã có sẽ được bỏ qua, kể cả khi giá hay kho đã thay đổi. Nếu không tải được JSON thì script báo và dùng 3 sản phẩm mẫu với 9 biến thể. Chế độ preview chỉ đọc và đếm dữ liệu nguồn. Chạy import sau khi nguồn hoạt động lại sẽ giữ các sản phẩm mẫu đã có.

**Chỉ dùng khi chủ động muốn xóa dữ liệu ứng dụng.** `npm run db:reset -- --confirm` xóa các dòng trong 22 bảng và seed lại trong cùng transaction. Lệnh giữ schema, login và sequence. Sản phẩm cần import lại. Thiếu cờ xác nhận thì lệnh từ chối. Không dùng reset để xử lý lỗi kết nối.

## 4. Khắc phục sự cố

- **ELOGIN** — kiểm tra chế độ xác thực sau restart, login được bật và ánh xạ đúng user trong MayStudio. Đối chiếu mật khẩu trong .env. Có thể thử `sqlcmd -S tcp:localhost,14330 -U maystudio_app -C -b -I -f 65001 -d MayStudio -Q "SELECT DB_NAME(),USER_NAME()"` rồi nhập mật khẩu tại dấu nhắc.
- **ESOCKET / ETIMEOUT** — kiểm tra service đang chạy, TCP/IP đã bật đúng instance và IPAll đã tắt cổng động. Thử `Test-NetConnection localhost -Port 14330`. Nếu shared memory hoạt động nhưng TCP không hoạt động, kiểm tra lại cổng đang lắng nghe và restart.
- **DB_CONFIG** — kiểm tra DB_PASSWORD, không dùng sa. `DB_TRUST_CERT=true` dùng cho chứng chỉ local. Không đưa thông tin SQL vào biến VITE_*.
- `npm test` trong server chạy các test Node, không yêu cầu DB. Vite vẫn mặc định chạy mock. Giai đoạn 2 mới cung cấp endpoint health.
