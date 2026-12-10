// Tài khoản demo để trình diễn giao diện admin ở môi trường phát triển.
// Khi nối backend thật, chuyển việc kiểm tra thông tin này sang máy chủ.
export const DEMO_ADMIN_CREDENTIALS = {
  email: 'admin@gmail.com',
  password: '123456',
};

// Tài khoản demo shipper để trình diễn; TODO(server): xác thực và phân quyền ở máy chủ.
export const DEMO_SHIPPER_CREDENTIALS = {
  email: 'shipper@gmail.com',
  password: '123456',
  id: 'SP-0217',
  name: 'Trần Văn Nam',
};
