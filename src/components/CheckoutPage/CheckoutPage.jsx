import { useState } from 'react';
import { Link } from 'react-router-dom';
import MyHeader from '../Header/Header.jsx';
import MyFooter from '../Footer/Footer.jsx';
import { useAuth } from '../../contexts/useAuth.js';
import { getCartItems } from '../../utils/cartStore.js';
import { placeOrder } from '../../utils/orderStore.js';
import useProducts from '../../hooks/useProducts.js';
import styles from './styles.module.scss';

export default function CheckoutPage() {
  const { user } = useAuth();
  const { products } = useProducts();
  const [customer, setCustomer] = useState({ name: user?.name ?? user?.fullName ?? '', phone: user?.phone ?? '', address: '', note: '' });
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);
  const items = getCartItems();
  const change = (event) => setCustomer((current) => ({ ...current, [event.target.name]: event.target.value }));
  function submit(event) {
    event.preventDefault();
    const result = placeOrder({ ...customer, userId: user?.id ?? user?._id ?? null, email: user?.email ?? '' }, { products });
    if (!result.ok) { setError(result.error); return; }
    setError('');
    setOrder(result.order);
  }
  return <><MyHeader /><main className={styles.page}>{order ? <section><h1>Đặt hàng thành công</h1><p>Mã đơn: {order.id}</p><Link to='/'>Tiếp tục mua sắm</Link></section> : <><h1>Thanh toán</h1>{!items.length ? <p>Giỏ hàng đang trống. <Link to='/cart'>Quay lại giỏ hàng</Link></p> : <form onSubmit={submit}><label>Họ tên<input name='name' value={customer.name} onChange={change} required /></label><label>Số điện thoại<input name='phone' value={customer.phone} onChange={change} required pattern='[0-9+() .-]{8,20}' /></label><label>Địa chỉ<input name='address' value={customer.address} onChange={change} required /></label><label>Ghi chú<textarea name='note' value={customer.note} onChange={change} /></label>{error && <p role='alert'>{error}</p>}<button type='submit'>Đặt hàng</button></form>}</>}</main><MyFooter /></>;
}
