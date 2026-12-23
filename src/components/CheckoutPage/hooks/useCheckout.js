import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../contexts/useAuth.js';
import useCartItems from '@/hooks/useCartItems';
import { placeOrder } from '../../../utils/orderStore.js';
import useProducts from '../../../hooks/useProducts.js';
import { SEPAY_RECEIVER } from '@/config/sepay';
import { getSepayPayment } from '@/utils/sepayPayment';
import useOrders from '@/hooks/useOrders';
/** Quản lý trạng thái và thao tác checkout cho component. */
export default function useCheckout() {
  const { user } = useAuth();
  const { products } = useProducts();
  const fullName = String(user?.name ?? user?.fullName ?? '')
    .trim()
    .split(/\s+/);
  const [customer, setCustomer] = useState(() => ({
    firstName: fullName.slice(0, -1).join(' '),
    lastName: fullName.at(-1) ?? '',
    company: '',
    country: 'Việt Nam',
    address: '',
    apartment: '',
    city: '',
    state: '',
    zip: '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    note: '',
  }));
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [error, setError] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const { orders } = useOrders();
  const orderId = searchParams.get('order');
  const order = orders.find((item) => String(item.id) === orderId);
  const [paymentReference] = useState(
    () =>
      `DH${Date.now()}${Math.floor(Math.random() * 100000)
        .toString()
        .padStart(5, '0')}`
  );
  const [qrError, setQrError] = useState('');
  const [qrAttempt, setQrAttempt] = useState(0);
  const { items, total: subtotal } = useCartItems();
  const sepayPayment = getSepayPayment(
    SEPAY_RECEIVER,
    order?.total ?? subtotal,
    order?.id ?? paymentReference
  );
  /** Thử lại qr. */
  const retryQr = () => {
    setQrError('');
    setQrAttempt((attempt) => attempt + 1);
  };
  /** Thực hiện xử lý change. */
  const change = (event) =>
    setCustomer((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  /** Gửi. */
  function submit(event) {
    event.preventDefault();
    if (paymentMethod === 'sepay' && !sepayPayment.ready) {
      setError(
        'Chưa có đủ thông tin tài khoản nhận tiền hoặc số tiền không hợp lệ. Vui lòng chọn thanh toán khi nhận hàng.'
      );
      return;
    }
    const name = [customer.firstName, customer.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();
    const address = [
      customer.address,
      customer.apartment,
      customer.city,
      customer.state,
      customer.zip,
      customer.country,
    ]
      .filter(Boolean)
      .join(', ');
    const result = placeOrder(
      {
        ...customer,
        name,
        address,
        paymentMethod,
        userId: user?.id ?? user?._id ?? null,
        email: customer.email,
      },
      {
        products,
        ...(paymentMethod === 'sepay'
          ? { createId: () => paymentReference }
          : {}),
      }
    );
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError('');
    // TODO(server): xác nhận nhận tiền bằng webhook phía server; không xác nhận từ QR hay thao tác của khách.
    // Đơn hàng và tồn kho hiện chỉ chia sẻ trong cùng một trình duyệt.
    setSearchParams({ order: result.order.id }, { replace: true });
    window.scrollTo(0, 0);
  }
  return {
    customer,
    paymentMethod,
    setPaymentMethod,
    error,
    setError,
    order,
    items,
    subtotal,
    sepayPayment,
    qrError,
    setQrError,
    qrAttempt,
    retryQr,
    change,
    submit,
  };
}
