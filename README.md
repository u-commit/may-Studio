# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Giỏ hàng và chuyển khoản SePay

Chạy `npm run dev`. Đơn hàng, tồn kho và giỏ hàng lưu bằng localStorage; dữ liệu chỉ chia sẻ trong cùng một trình duyệt. Không có backend hoặc cơ sở dữ liệu.

Tài khoản nhận tiền công khai được cấu hình tại `src/config/sepay.js`. Chọn SePay rồi bấm **Đặt đơn chờ thanh toán** sẽ tạo đơn local ở trạng thái `pending` và mở bước **Trạng thái đơn hàng**. QR `qronly`, ngân hàng, chủ tài khoản, số tài khoản, số tiền và nội dung chuyển khoản chỉ hiển thị tại bước này. Đường dẫn có mã đơn giúp mở lại trạng thái sau khi tải lại trang. QR dùng tổng tiền đã chốt của đơn, không đánh dấu đã nhận tiền từ ảnh QR, nút bấm hoặc chuyển hướng trình duyệt.

Chưa có kết nối tự động đối soát khoản chuyển tiền. `TODO(server)`: chuyển tạo mã đơn, xác thực số tiền và nhận webhook SePay sang server khi có backend; giữ các thay đổi trạng thái đơn tại `orderStore.js`. Không đặt API key hoặc webhook secret trong frontend. Không cần thêm thư viện để hiển thị QR.

Kiểm tra giao diện: `npx playwright test tests/e2e/cart.spec.js tests/e2e/sepay.spec.js`. Test SePay chặn yêu cầu ảnh và dùng ảnh giả lập có nhãn kiểm thử; không chuyển tiền hoặc gọi SePay API. Kiểm thử tiện ích QR: `npx jest --runInBand src/utils/__tests__/sepayPayment.test.js`.

Để kiểm thử xác nhận tiền sau khi có backend: bật **Test mode** trong my.sepay.vn, dùng tài khoản/VA thử nghiệm và **Mô phỏng giao dịch**; đây là bước chưa triển khai trong bản local hiện tại.

Tài liệu: https://developer.sepay.vn/vi/tien-ich-khac/tao-qr-code

Admin kiểm tra ngân hàng rồi vào **Đơn hàng → Xác nhận đã nhận tiền → Đã kiểm tra và nhận đủ tiền**. Tất cả thay đổi đi qua `updateOrderStatus`; đơn chuyển sang `confirmed`, trạng thái thanh toán là `paid` và có thời gian xác nhận thủ công. Trang trạng thái của khách cập nhật **Thanh toán thành công** qua sự kiện localStorage, kể cả ở tab khác trong cùng trình duyệt. Tài khoản khách → **Đơn hàng** cũng hiển thị kết quả và liên kết xem QR/xác nhận. Đây là xác nhận thủ công, chưa tự nhận giao dịch SePay; hủy đơn đã trả tiền không tự hoàn tiền.
