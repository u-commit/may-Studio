import { getSepayPayment } from '../sepayPayment';

const receiver = {
  bank: 'MBBank',
  bankName: 'MB Bank',
  accountNumber: '0000123456',
  accountName: 'CỬA HÀNG THỬ NGHIỆM',
  memoPrefix: '',
};

test('QR qronly giữ số 0 đầu, đúng số tiền, chủ tài khoản và mã chuyển khoản', () => {
  const payment = getSepayPayment(receiver, 500000, 'DH123456');
  expect(payment).toMatchObject({
    ready: true,
    amount: 500000,
    accountNumber: '0000123456',
    accountName: receiver.accountName,
    memo: 'DH123456',
  });
  const url = new URL(payment.qrUrl);
  expect(url.origin + url.pathname).toBe('https://vietqr.app/img');
  expect(Object.fromEntries(url.searchParams)).toEqual({
    bank: 'MBBank',
    acc: '0000123456',
    amount: '500000',
    des: 'DH123456',
    template: 'qronly',
    showinfo: 'true',
    holder: 'CUA HANG THU NGHIEM',
  });
});

test.each([
  0,
  -1,
  1.5,
  Infinity,
  NaN,
  'không hợp lệ',
  Number.MAX_SAFE_INTEGER + 1,
])('không tạo QR với số tiền không hợp lệ: %s', (amount) => {
  expect(getSepayPayment(receiver, amount, 'DH123').qrUrl).toBe('');
});

test.each(['bank', 'accountNumber', 'accountName'])(
  'không tạo QR nếu thiếu %s',
  (key) => {
    expect(
      getSepayPayment({ ...receiver, [key]: '' }, 500000, 'DH123')
    ).toMatchObject({ configured: false, ready: false, qrUrl: '' });
  }
);

test('giữ mã tham chiếu và cập nhật QR khi tổng tiền thay đổi', () => {
  const first = getSepayPayment(receiver, 250000, 'DH123');
  const next = getSepayPayment(receiver, 500000, 'DH123');
  expect(next.qrUrl).not.toBe(first.qrUrl);
  expect(next.memo).toBe(first.memo);
  expect(new URL(next.qrUrl).searchParams.get('amount')).toBe('500000');
});

test('nội dung chỉ có chữ không dấu, số và khoảng trắng, có thể cấu hình tiền tố ngân hàng', () => {
  const payment = getSepayPayment(
    { ...receiver, memoPrefix: 'SEVQR' },
    250000,
    'ĐH-123'
  );
  expect(payment.memo).toBe('SEVQR DH123');
  expect(getSepayPayment(receiver, 250000, '').ready).toBe(false);
});
