import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCheck, FiCreditCard, FiShield, FiTruck } from 'react-icons/fi';
import MyHeader from '../Header/Header.jsx';
import MyFooter from '../Footer/Footer.jsx';
import Button from '../Button/Button.jsx';
import { useAuth } from '../../contexts/useAuth.js';
import { getCartItems } from '../../utils/cartStore.js';
import { placeOrder } from '../../utils/orderStore.js';
import useProducts from '../../hooks/useProducts.js';
import styles from './styles.module.scss';

const formatMoney = value => `${(Number(value) || 0).toLocaleString('vi-VN')} ₫`;

export default function CheckoutPage() {
  const { user } = useAuth();
  const { products } = useProducts();
  const fullName = String(user?.name ?? user?.fullName ?? '').trim().split(/\s+/);
  const [customer, setCustomer] = useState({ firstName: fullName.slice(0, -1).join(' '), lastName: fullName.at(-1) ?? '', company: '', country: 'Việt Nam', address: '', apartment: '', city: '', state: '', zip: '', email: user?.email ?? '', phone: user?.phone ?? '', note: '' });
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);
  const items = getCartItems();
  const subtotal = useMemo(() => items.reduce((sum, item) => sum + (Number(item.price ?? item.salePrice) || 0) * (Number(item.quantity) || 0), 0), [items]);
  const change = event => setCustomer(current => ({ ...current, [event.target.name]: event.target.value }));

  function submit(event) {
    event.preventDefault();
    if (paymentMethod === 'sepay') {
      setError('SePay Sandbox chưa được nối với backend. Chưa tạo đơn và chưa ghi nhận thanh toán.');
      return;
    }
    const name = [customer.firstName, customer.lastName].filter(Boolean).join(' ').trim();
    const address = [customer.address, customer.apartment, customer.city, customer.state, customer.zip, customer.country].filter(Boolean).join(', ');
    const result = placeOrder({ ...customer, name, address, paymentMethod, userId: user?.id ?? user?._id ?? null, email: customer.email }, { products });
    if (!result.ok) { setError(result.error); return; }
    setError('');
    setOrder(result.order);
  }

  return <>
    <MyHeader />
    <div className={styles.checkoutTop}>
      <nav className={styles.steps} aria-label="Tiến trình mua hàng">
        <Link to="/cart"><span>1</span> Giỏ hàng</Link><i aria-hidden="true" />
        <span className={styles.current} aria-current="step"><span>2</span> Thanh toán</span><i aria-hidden="true" />
        <span className={styles.upcoming}><span>3</span> Trạng thái đơn</span>
      </nav>
    </div>
    <main className={styles.page}>
      {order ? <section className={styles.success}>
        <span><FiCheck aria-hidden="true" /></span>
        <p className={styles.eyebrow}>ĐẶT HÀNG THÀNH CÔNG</p>
        <h1>Cảm ơn bạn đã đặt hàng</h1>
        <p>Mã đơn hàng: <strong>{order.id}</strong></p>
        <p>Thanh toán khi nhận hàng (COD)</p>
        <Link to="/">Tiếp tục mua sắm</Link>
      </section> : !items.length ? <section className={styles.empty}>
        <p>Giỏ hàng đang trống.</p><Link to="/cart">Quay lại giỏ hàng</Link>
      </section> : <form className={styles.checkout} onSubmit={submit}>
        <section className={styles.billing}>
          <header className={styles.sectionHeading}><span>THÔNG TIN THANH TOÁN</span></header>
          <div className={styles.fields}>
            <label>Họ và tên đệm *<input name="firstName" autoComplete="given-name" value={customer.firstName} onChange={change} required /></label>
            <label>Tên *<input name="lastName" autoComplete="family-name" value={customer.lastName} onChange={change} required /></label>
            <label className={styles.full}>Tên công ty <span className={styles.optional}>(không bắt buộc)</span><input name="company" value={customer.company} onChange={change} /></label>
            <label className={styles.full}>Quốc gia / Khu vực *<select name="country" value={customer.country} onChange={change} required><option>Việt Nam</option></select></label>
            <label className={styles.full}>Địa chỉ đường *<input name="address" autoComplete="address-line1" value={customer.address} onChange={change} required placeholder="Số nhà và tên đường" /></label>
            <label className={styles.full}>Căn hộ, tầng, phòng <span className={styles.optional}>(không bắt buộc)</span><input name="apartment" autoComplete="address-line2" value={customer.apartment} onChange={change} /></label>
            <label className={styles.full}>Tỉnh / Thành phố *<input name="city" autoComplete="address-level2" value={customer.city} onChange={change} required /></label>
            <label className={styles.full}>Quận / Huyện *<input name="state" autoComplete="address-level1" value={customer.state} onChange={change} required /></label>
            <label className={styles.full}>Mã bưu chính<input name="zip" autoComplete="postal-code" value={customer.zip} onChange={change} /></label>
            <label className={styles.full}>Email *<input name="email" type="email" autoComplete="email" value={customer.email} onChange={change} required /></label>
            <label className={styles.full}>Số điện thoại *<input name="phone" type="tel" autoComplete="tel" value={customer.phone} onChange={change} required pattern="[0-9+() .-]{8,20}" /></label>
          </div>
          <section className={styles.additional}>
            <header className={styles.sectionHeading}><span>THÔNG TIN BỔ SUNG</span></header>
            <label>Ghi chú đơn hàng <span className={styles.optional}>(không bắt buộc)</span><textarea name="note" value={customer.note} onChange={change} rows={4} placeholder="Ghi chú về đơn hàng, ví dụ lưu ý khi giao hàng" /></label>
          </section>
        </section>

        <aside className={styles.summary}>
          <h2>ĐƠN HÀNG CỦA BẠN</h2>
          <div className={styles.items}>{items.map((item, index) => <div className={styles.item} key={item.variantId ?? item.id ?? index}>
            {item.image ? <img src={item.image} alt="" /> : <span className={styles.imagePlaceholder} />}
            <div><strong>{item.name}</strong><small>{item.size ? `Size: ${item.size} · ` : ''}SL: {item.quantity}</small><small>Đơn giá: {formatMoney(item.price ?? item.salePrice)}</small></div>
          </div>)}</div>
          <div className={styles.total}><span>Tạm tính</span><strong>{formatMoney(subtotal)}</strong></div>
          <div className={`${styles.total} ${styles.grandTotal}`}><span>Tổng cộng</span><strong>{formatMoney(subtotal)}</strong></div>
          <fieldset className={styles.methods}>
            <legend>Phương thức thanh toán</legend>
            <label className={styles.paymentOption}><input type="radio" name="paymentMethod" value="sepay" checked={paymentMethod === 'sepay'} onChange={event => { setPaymentMethod(event.target.value); setError(''); }} /><span><strong>Chuyển khoản qua SePay</strong><small>Thanh toán QR · Sandbox</small></span></label>
            {paymentMethod === 'sepay' && <div className={styles.sepayDetails}>
              <div className={styles.qrPlaceholder} aria-label="Vị trí mã QR SePay Sandbox"><FiCreditCard /><span>QR SePay Sandbox</span></div>
              <p>QR sẽ hiện sau khi cấu hình kết nối Sandbox.</p>
            </div>}
            <label className={styles.paymentOption}><input type="radio" name="paymentMethod" value="cod" checked={paymentMethod === 'cod'} onChange={event => { setPaymentMethod(event.target.value); setError(''); }} /><span><strong>Thanh toán khi nhận hàng</strong><small>Trả tiền khi nhận đơn</small></span></label>
          </fieldset>
          {paymentMethod === 'sepay' && <p className={styles.setupNotice}>Chưa cấu hình tài khoản nhận tiền và IPN Sandbox.</p>}
          {error && <p className={styles.error} role="alert">{error}</p>}
          <Button type="submit" className={styles.submit} content={paymentMethod === 'sepay' ? 'TIẾP TỤC VỚI SEPAY' : 'ĐẶT HÀNG'} />
          <div className={styles.secure}><FiShield aria-hidden="true" /><span>Thanh toán an toàn<br />Thông tin của bạn được bảo mật</span></div>
        </aside>
      </form>}
    </main>
    <MyFooter />
  </>;
}
