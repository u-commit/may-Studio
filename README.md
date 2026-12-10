# React + Vite

## Shipper và ảnh xác nhận giao hàng

Mở `/shipper` sau khi đăng nhập bằng tài khoản demo **shipper@gmail.com / 123456** (Trần Văn Nam, SP-0217). Admin demo: **admin@gmail.com / 123456**.

Luồng đơn: **Chờ xác nhận → Đã xác nhận → Shipper đã nhận đơn → Đang giao → Hoàn tất**. Admin xác nhận đơn/nhận tiền và có thể hủy đơn chưa hoàn tất để hoàn tồn kho. Shipper nhận đơn, bắt đầu giao rồi chụp/chọn ảnh mới được xác nhận đã giao. Đơn SePay phải được xác nhận đã thanh toán trước khi hoàn tất. Ảnh được nén bằng canvas, cạnh dài tối đa 1280px, data URL tối đa 512 KB; vị trí là tùy chọn. Nếu hết dung lượng, đơn vẫn ở trạng thái đang giao để thử lại với ảnh nhỏ hơn.

Admin xem dòng thời gian, shipper và ảnh (có thể phóng to) trong chi tiết đơn. Khách đăng nhập chỉ thấy đơn của mình và ảnh của đơn đã hoàn tất. Tổng quan dùng đơn thật để tính doanh thu và hiển thị đơn gần đây; không có dữ liệu mẫu.

**Dữ liệu chỉ lưu trong trình duyệt bằng localStorage**, đồng bộ sự kiện trong tab và giữa các tab cùng trình duyệt/cùng origin. Không chia sẻ đơn hay ảnh giữa điện thoại và máy tính; xóa dữ liệu trình duyệt sẽ mất dữ liệu. Quyền demo chỉ phục vụ trình diễn, chưa phải xác thực an toàn phía server.

Các `TODO(server)`: upload ảnh lên object storage và chỉ lưu URL; khóa nhận đơn đồng thời; xác thực shipper và phân quyền thao tác phía server; xác minh thời gian/vị trí; dùng API/transaction cho lưu đơn và tồn kho; xác thực webhook SePay để xác nhận thanh toán.

Kiểm thử: `npm run lint`, `npm test`, `npm run build`, `npx playwright test tests/e2e/orders.spec.js tests/e2e/shipper.spec.js`.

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

Admin kiểm tra ngân hàng rồi vào **Đơn hàng → Xác nhận đã nhận tiền → Đã kiểm tra và nhận đủ tiền**. Xác nhận tiền đi qua `updateOrderStatus`; đơn chuyển sang `confirmed`, trạng thái thanh toán là `paid` và có thời gian xác nhận thủ công. Trang trạng thái của khách cập nhật **Thanh toán thành công** qua sự kiện localStorage, kể cả ở tab khác trong cùng trình duyệt. Tài khoản khách → **Đơn hàng** cũng hiển thị kết quả và liên kết xem QR/xác nhận. Đây là xác nhận thủ công, chưa tự nhận giao dịch SePay; hủy đơn đã trả tiền không tự hoàn tiền.

<details>
<summary>Danh sách tệp triển khai shipper và giao diện Admin</summary>

Tệp thêm mới:

- `src/components/AdminPage/hooks/useOverviewOrders.js`
- `src/components/OrderDeliveryDetails/OrderDeliveryDetails.jsx`
- `src/components/OrderDeliveryDetails/styles.module.scss`
- `src/components/ShipperPage/DeliveryProofCapture/DeliveryProofCapture.jsx`
- `src/components/ShipperPage/DeliveryProofCapture/styles.module.scss`
- `src/components/ShipperPage/ShipperOrderCard/ShipperOrderCard.jsx`
- `src/components/ShipperPage/ShipperOrderCard/styles.module.scss`
- `src/components/ShipperPage/ShipperPage.jsx`
- `src/components/ShipperPage/hooks/useDeliveryProof.js`
- `src/components/ShipperPage/hooks/useShipperOrders.js`
- `src/components/ShipperPage/styles.module.scss`
- `tests/e2e/shipper.spec.js`

Tệp sửa (bao gồm cập nhật fixture kiểm thử cho hợp đồng đăng ký hiện có):

- `README.md`
- `src/Routes/Routes.js`
- `src/apis/__tests__/customerService.test.js`
- `src/apis/__tests__/mockHandlers.test.js`
- `src/apis/authService.js`
- `src/apis/mock/mockHandlers.js`
- `src/assets/styles/_variable.scss`
- `src/assets/styles/variables.scss`
- `src/components/AdminPage/AdminHeader/styles.module.scss`
- `src/components/AdminPage/AdminPage.jsx`
- `src/components/AdminPage/AdminSidebar/styles.module.scss`
- `src/components/AdminPage/OrdersSection/OrdersSection.jsx`
- `src/components/AdminPage/OrdersSection/styles.module.scss`
- `src/components/AdminPage/OverviewDashboard/OverviewDashboard.jsx`
- `src/components/AdminPage/OverviewDashboard/styles.module.scss`
- `src/components/AdminPage/PageHeading/PageHeading.jsx`
- `src/components/AdminPage/PageHeading/styles.module.scss`
- `src/components/AdminPage/hooks/__tests__/useAdminOrders.test.js`
- `src/components/AdminPage/styles.module.scss`
- `src/components/ContentSideBar/Login/hooks/useLogin.js`
- `src/components/CustomerProfile/CustomerProfile.jsx`
- `src/components/CustomerProfile/styles.module.scss`
- `src/components/ProtectedRoute.jsx`
- `src/config/auth.js`
- `src/utils/__tests__/orderStore.test.js`
- `src/utils/imageUpload.js`
- `src/utils/orderStore.js`
- `src/utils/orderStore.test.js`
- `tests/e2e/orders.spec.js`

Các thay đổi có sẵn tại `src/components/CheckoutPage/styles.module.scss` và `tests/e2e/sepay.spec.js` được giữ nguyên.

</details>
