# MÂY Studio — Hướng dẫn Cài đặt, Kết nối Database & Chạy Website

Tài liệu duy nhất hướng dẫn cách chạy website **MÂY Studio** (Frontend React + Vite) và thiết lập kết nối **Backend API + SQL Server** trên máy Windows.

---

## 1. Yêu cầu môi trường & Cấu trúc thư mục

- **Node.js `>= 22.16`** (kiểm tra bằng `node -v`)
- **SQL Server trên Windows** (`MSSQLSERVER` hoặc `SQLEXPRESS`) — *chỉ bắt buộc khi chạy phần Backend + Database*
- **`sqlcmd`** nằm trên `PATH` (ODBC SQL Server Command Line Utilities) và quyền **`sysadmin`** (Windows Authentication) để khởi tạo DB lần đầu

Cấu trúc dự án:
- Thư mục gốc (**Frontend** React + Vite): `may-Studio-main/`
- Thư mục **Backend API & SQL Server**: `may-Studio-main/server/`

> **Lưu ý kiến trúc hiện tại**: Frontend mặc định chạy ở chế độ mock (`VITE_USE_MOCK=true`), lưu giỏ hàng, đơn hàng, tồn kho và ảnh giao hàng bằng `localStorage` trong trình duyệt. Backend trong `server/` hiện ở **Giai đoạn 2** (đã có schema 22 bảng SQL Server, seed dữ liệu, import sản phẩm và endpoint `GET /api/v1/health`, chưa có các route nghiệp vụ `/auth/*`, `/orders`, `/me`, ...). Bạn có thể chạy **riêng Frontend** để trải nghiệm giao diện ngay, hoặc chạy **cả Frontend + Backend + SQL Server** theo hướng dẫn bên dưới.

---

## 2. Chạy nhanh Website (Frontend)

Mở PowerShell tại thư mục gốc dự án (`may-Studio-main`):

```powershell
# 1. Cài đặt thư viện (chỉ cần chạy lần đầu nếu chưa có node_modules)
npm install

# 2. Khởi động website
npm run dev
```

Mở trình duyệt tại: **`http://localhost:5173`**

### Tài khoản demo đăng nhập
| Vai trò | Email | Mật khẩu | Ghi chú |
| --- | --- | --- | --- |
| **Admin** | `admin@gmail.com` | `123456` | Quản trị tổng quan, sản phẩm, xác nhận đơn & thanh toán |
| **Shipper** | `shipper@gmail.com` | `123456` | Mở `/shipper` sau khi đăng nhập (Trần Văn Nam, mã `SP-0217`) |
| **Khách hàng** | `demo@shop.vn` | `Demo1234` | Tài khoản khách hàng mẫu (kèm 2 địa chỉ trong DB seed) |

---

## 3. Kết nối Database (SQL Server) & Chạy Backend API

### Bước 1: Chuẩn bị SQL Server (Mixed Mode + TCP/IP + Cổng tĩnh)

Node.js (`mssql` / driver `tedious`) bắt buộc kết nối qua **TCP/IP** bằng **SQL Server Authentication**.

1. **Kiểm tra SQL Server đang chạy trên máy**:
   ```powershell
   Get-Service -Name '*SQL*' | Format-Table Name, DisplayName, Status -AutoSize
   ```
   - Nếu đang chạy instance mặc định **`MSSQLSERVER`**: dùng cổng **`1433`**.
   - Nếu đang chạy **`SQLEXPRESS`**: đặt cổng tĩnh **`14330`** (hoặc cổng tùy chọn) và điền khớp vào `DB_PORT`.

2. **Bật Mixed Mode** (nếu chưa bật):
   - Mở **SSMS**, kết nối vào `localhost` (hoặc `localhost\SQLEXPRESS`) bằng **Windows Authentication**.
   - Chuột phải tên Server → **Properties** → **Security** → chọn **SQL Server and Windows Authentication mode** → **OK**.

3. **Bật TCP/IP và cổng tĩnh**:
   - **Cách nhanh (PowerShell Run as Administrator)** — dùng cho `MSSQLSERVER` (SQL Server 2022):
     ```powershell
     Set-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Microsoft SQL Server\MSSQL16.MSSQLSERVER\MSSQLServer\SuperSocketNetLib\Tcp' -Name 'Enabled' -Value 1
     Restart-Service -Name 'MSSQLSERVER' -Force
     ```
   - **Cách bằng giao diện (dùng cho mọi instance)**:
     1. Nhấn `Win + R`, gõ `SQLServerManager16.msc` (với SQL Server 2022) và chạy bằng quyền **Administrator**.
     2. Vào **SQL Server Network Configuration** → **Protocols for MSSQLSERVER** (hoặc **SQLEXPRESS**) → chuột phải **TCP/IP** → **Enable**.
     3. Nhấp đúp **TCP/IP** → tab **IP Addresses** → kéo xuống mục **IPAll**:
        - **TCP Dynamic Ports**: xóa trống (xóa cả số `0` nếu có).
        - **TCP Port**: đặt `1433` (cho `MSSQLSERVER`) hoặc `14330` (cho `SQLEXPRESS`).
     4. Vào **SQL Server Services** → chuột phải **SQL Server (MSSQLSERVER)** (hoặc **SQLEXPRESS**) → **Restart**.

4. **Kiểm tra SQL Server đã mở TCP và Mixed Mode chưa** (thay `1433` bằng cổng của bạn nếu khác):
   ```powershell
   sqlcmd -S tcp:localhost,1433 -E -C -I -b -f 65001 -W -Q "SELECT @@SERVERNAME AS instance, CONVERT(INT,SERVERPROPERTY('IsIntegratedSecurityOnly')) AS windows_only, CONNECTIONPROPERTY('local_tcp_port') AS port"
   ```
   Đạt yêu cầu khi `windows_only = 0` và `port = 1433` (đúng cổng bạn đặt).

---

### Bước 2: Cài thư viện Backend & cấu hình `server/.env`

Mở PowerShell, di chuyển vào thư mục `server`:

```powershell
cd server
npm ci
if (-not (Test-Path -LiteralPath .env)) { Copy-Item -LiteralPath .env.example -Destination .env }
```

Mở file `server/.env` và điền thông tin khớp với SQL Server trên máy bạn:

```env
DB_SERVER=localhost
DB_PORT=1433
DB_NAME=MayStudio
DB_USER=maystudio_app
DB_PASSWORD=MatKhauManh@2026
DB_ENCRYPT=true
DB_TRUST_CERT=true
PORT=3000
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:4186
OTP_DEBUG=true
```

| Biến | Ghi chú |
| --- | --- |
| `DB_SERVER` | Dùng `localhost`. Khi nối qua cổng TCP cố định, **không** ghép thêm `\SQLEXPRESS`. |
| `DB_PORT` | `1433` cho `MSSQLSERVER`, hoặc `14330` nếu bạn cấu hình `SQLEXPRESS` ở cổng `14330`. |
| `DB_USER` | Giữ `maystudio_app`. **Không dùng `sa`** (hệ thống chặn `sa`). |
| `DB_PASSWORD` | Mật khẩu mạnh theo chính sách Windows (chữ hoa, chữ thường, số, ký tự đặc biệt), 1 dòng, không chứa `$(`, bọc trong dấu nháy kép nếu có `#`. |
| `DB_PROVISION_SERVER` | *(Tùy chọn)* Mặc định `provision.js` kết nối `lpc:localhost`. Nếu bạn dùng named instance như `SQLEXPRESS`, thêm dòng `DB_PROVISION_SERVER=lpc:localhost\SQLEXPRESS` vào `server/.env`. |

> Không commit `server/.env` lên Git (đã có trong `.gitignore`).

---

### Bước 3: Khởi tạo Database, Seed dữ liệu & Import sản phẩm (chạy 1 lần đầu)

Vẫn trong thư mục `server`, chạy lần lượt:

```powershell
# 1. Tạo DB MayStudio, login/user maystudio_app, 22 bảng và sequence
npm run db:provision

# 2. Seed địa giới hành chính và tài khoản mẫu (admin, shipper, demo)
npm run db:setup

# 3. Import sản phẩm & biến thể (tự dùng 3 sản phẩm mẫu nếu nguồn ngoài không phản hồi)
npm run db:import-products
```

| Lệnh bổ sung | Tác dụng |
| --- | --- |
| `npm run db:import-products -- --preview` | Chỉ xem trước số sản phẩm/biến thể từ nguồn mà không ghi vào DB. |
| `npm run db:reset -- --confirm` | **Cẩn thận:** Xóa toàn bộ dữ liệu trong 22 bảng và seed lại (giữ nguyên schema/login). Cần chạy lại `db:import-products` sau khi reset. Không dùng để sửa lỗi kết nối. |

---

### Bước 4: Chạy Backend & Kiểm tra kết nối

Từ những lần sau, bạn chỉ cần chạy 2 cửa sổ PowerShell song song:

- **Terminal 1 (Backend API)** tại `may-Studio-main/server`:
  ```powershell
  npm start
  # Hoặc npm run dev để tự reload khi sửa code
  ```
- **Terminal 2 (Frontend Web)** tại `may-Studio-main`:
  ```powershell
  npm run dev
  ```

Kiểm tra kết nối DB tại **`http://localhost:3000/api/v1/health`** hoặc chạy PowerShell:
```powershell
Invoke-RestMethod http://localhost:3000/api/v1/health
```
- **HTTP 200** với `{"ok": true, "database": "connected"}`: kết nối SQL Server thành công.
- **HTTP 503** với `database: unavailable`: SQL Server chưa sẵn sàng hoặc sai cấu hình (đổi `.env` xong cần chạy lại `npm start`).

### Xem Database bằng SSMS
Mở **SSMS** → Server name: `localhost` (hoặc `.`; dùng `localhost\SQLEXPRESS` nếu cài Express) → đăng nhập bằng **Windows Authentication** hoặc **SQL Server Authentication** (`maystudio_app` + mật khẩu trong `server/.env`) → mở **Databases → MayStudio → Tables** (22 bảng tiếng Việt không dấu).

---

## 4. Hướng dẫn các luồng tính năng chính trên Website

### 4.1. Luồng đơn hàng, Shipper & Ảnh xác nhận giao hàng
- Đăng nhập Shipper (`shipper@gmail.com / 123456`) rồi mở `/shipper`.
- Luồng trạng thái đơn: **Chờ xác nhận → Đã xác nhận → Shipper đã nhận đơn → Đang giao → Hoàn tất**.
- **Admin** xác nhận đơn / xác nhận đã nhận tiền và có thể hủy đơn chưa hoàn tất để hoàn tồn kho; xem dòng thời gian, shipper và phóng to ảnh giao hàng trong chi tiết đơn.
- **Shipper** nhận đơn, bắt đầu giao rồi chụp/chọn ảnh mới được xác nhận đã giao. Ảnh được nén bằng canvas (cạnh dài tối đa `1280px`, data URL tối đa `512 KB`), vị trí là tùy chọn.
- **Khách hàng** đăng nhập chỉ thấy đơn của mình và ảnh của đơn đã hoàn tất.
- **Lưu ý dữ liệu trình duyệt**: Dữ liệu giỏ hàng, đơn hàng và ảnh hiện lưu trong `localStorage`, đồng bộ giữa các tab cùng trình duyệt/cùng origin, không chia sẻ giữa điện thoại và máy tính; xóa dữ liệu trình duyệt sẽ mất dữ liệu.

### 4.2. Giỏ hàng & Chuyển khoản SePay
- Tài khoản nhận tiền công khai cấu hình tại `src/config/sepay.js`.
- Chọn **SePay** rồi bấm **Đặt đơn chờ thanh toán** để tạo đơn ở trạng thái `pending` và mở bước **Trạng thái đơn hàng** (hiển thị QR `qronly`, thông tin ngân hàng, số tiền và nội dung chuyển khoản; đường dẫn có mã đơn giúp mở lại sau khi tải lại trang).
- **Xác nhận thanh toán thủ công**: Bản local chưa tự đối soát webhook SePay. Admin kiểm tra giao dịch ngân hàng rồi vào **Đơn hàng → Xác nhận đã nhận tiền → Đã kiểm tra và nhận đủ tiền** để chuyển đơn sang `confirmed` / `paid` (đơn SePay phải được xác nhận đã thanh toán trước khi shipper hoàn tất; hủy đơn đã trả tiền không tự hoàn tiền).
- Tài liệu tạo QR SePay: https://developer.sepay.vn/vi/tien-ich-khac/tao-qr-code

### 4.3. Các hạng mục `TODO(server)` khi nối API thật
- Chuyển lưu đơn, tồn kho, tạo mã đơn và xác thực số tiền sang API/transaction phía server.
- Upload ảnh giao hàng lên object storage và chỉ lưu URL; khóa nhận đơn đồng thời; xác thực & phân quyền Admin/Shipper phía server; xác minh thời gian/vị trí.
- Nhận và xác thực webhook SePay phía server (không đặt API key hoặc webhook secret trong frontend).

---

## 5. Kiểm thử & Build

```powershell
# Tại thư mục gốc may-Studio-main (Frontend)
npm run lint
npm test
npm run build

# Kiểm thử E2E bằng Playwright
npx playwright test tests/e2e/orders.spec.js tests/e2e/shipper.spec.js
npx playwright test tests/e2e/cart.spec.js tests/e2e/sepay.spec.js

# Kiểm thử tiện ích QR SePay
npx jest --runInBand src/utils/__tests__/sepayPayment.test.js

# Tại thư mục server (Backend - không yêu cầu đang kết nối DB)
cd server
npm test
```

---

## 6. Khắc phục sự cố thường gặp

| Mã lỗi / Triệu chứng | Nguyên nhân | Cách xử lý |
| --- | --- | --- |
| `ESOCKET` / `ETIMEOUT` | Dịch vụ SQL Server đang dừng, chưa bật TCP/IP, sai `DB_PORT`, hoặc chưa restart service. | Chạy `Test-NetConnection localhost -Port 1433`. Nếu `TcpTestSucceeded` là `False`, làm lại **Bước 1** (bật TCP/IP, tắt Dynamic Ports, đặt cổng tĩnh và Restart SQL Server). |
| `ELOGIN` | Chưa bật Mixed Mode, sai `DB_PASSWORD`, hoặc login chưa ánh xạ user trong `MayStudio`. | Kiểm tra `windows_only = 0` ở Bước 1. Thử đăng nhập trực tiếp: `sqlcmd -S tcp:localhost,1433 -U maystudio_app -C -b -I -f 65001 -d MayStudio -Q "SELECT DB_NAME(), USER_NAME()"` để đối chiếu mật khẩu. |
| `DB_CONFIG` | `DB_PASSWORD` đang trống trong `server/.env` hoặc `DB_USER` đang đặt là `sa`. | Điền `DB_PASSWORD` hợp lệ, giữ `DB_USER=maystudio_app` trong `server/.env` và khởi động lại Node. |
| `db:provision` lỗi kết nối | Sai tên instance SQL Server hoặc thiếu quyền `sysadmin`. | Nếu dùng `SQLEXPRESS`, thêm `DB_PROVISION_SERVER=lpc:localhost\SQLEXPRESS` vào `server/.env`. Nếu dùng `MSSQLSERVER`, giữ mặc định `lpc:localhost`. |
| `EREQUEST` | Chưa chạy `db:provision` trước khi chạy `db:setup`, hoặc thiếu quyền ghi bảng. | Chạy lại `npm run db:provision` trước rồi chạy `npm run db:setup`. |
