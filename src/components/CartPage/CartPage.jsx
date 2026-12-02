import { Link, useNavigate } from 'react-router-dom';
import { FiShoppingBag, FiTrash2 } from 'react-icons/fi';
import MyHeader from '../Header/Header.jsx';
import MyFooter from '../Footer/Footer.jsx';
import Button from '../Button/Button.jsx';
import useCart from '@/hooks/useCart';
import {
  clearCart,
  removeCartItem,
  updateCartItemQuantity,
} from '@/utils/cartStore';
import styles from './styles.module.scss';

const formatMoney = (value) =>
  `${(Number(value) || 0).toLocaleString('vi-VN')} ₫`;

export default function CartPage() {
  const { products, items, messages, total } = useCart();
  const navigate = useNavigate();

  return (
    <>
      <MyHeader products={products} transparent={false} />
      <div className={styles.cartTop}>
        <nav className={styles.steps} aria-label='Tiến trình mua hàng'>
          <span className={styles.current} aria-current='step'>
            <span>1</span> Giỏ hàng
          </span>
          <i aria-hidden='true' />
          <span>
            <span>2</span> Thanh toán
          </span>
          <i aria-hidden='true' />
          <span>
            <span>3</span> Trạng thái đơn
          </span>
        </nav>
        <p>Kiểm tra sản phẩm và số lượng trước khi thanh toán.</p>
      </div>
      <main className={styles.page}>
        <h1 className={styles.srOnly}>Giỏ hàng</h1>
        {messages.map((message) => (
          <p className={styles.notice} role='status' key={message}>
            {message}
          </p>
        ))}
        {items.length ? (
          <div className={styles.layout}>
            <section
              className={styles.products}
              aria-label='Sản phẩm trong giỏ hàng'
            >
              <table className={styles.table}>
                <caption className={styles.srOnly}>
                  Danh sách sản phẩm đã thêm vào giỏ hàng
                </caption>
                <thead>
                  <tr>
                    <th scope='col'>Sản phẩm</th>
                    <th scope='col'>Đơn giá</th>
                    <th scope='col'>SKU</th>
                    <th scope='col'>Số lượng</th>
                    <th scope='col'>Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td className={styles.productCell}>
                        <Link
                          to={`/product/${encodeURIComponent(item.productId)}`}
                          className={styles.productImage}
                          aria-label={`Xem chi tiết ${item.name}`}
                        >
                          {item.image ? (
                            <img src={item.image} alt='' />
                          ) : (
                            <span>MÂY</span>
                          )}
                        </Link>
                        <div className={styles.productInfo}>
                          <Link
                            to={`/product/${encodeURIComponent(item.productId)}`}
                          >
                            {item.name}
                          </Link>
                          <p>
                            {[
                              item.color && `Màu: ${item.color}`,
                              item.size && `Size: ${item.size}`,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </div>
                        <button
                          type='button'
                          className={styles.removeButton}
                          onClick={() => removeCartItem(item.id)}
                          aria-label={`Xóa ${item.name} khỏi giỏ hàng`}
                        >
                          <FiTrash2 aria-hidden='true' />
                        </button>
                      </td>
                      <td data-label='Đơn giá' className={styles.price}>
                        {formatMoney(item.price)}
                      </td>
                      <td data-label='SKU' className={styles.sku}>
                        {item.sku || '—'}
                      </td>
                      <td data-label='Số lượng'>
                        <div
                          className={styles.quantity}
                          aria-label={`Số lượng ${item.name}`}
                        >
                          <button
                            type='button'
                            aria-label='Giảm số lượng'
                            disabled={item.quantity <= 1}
                            onClick={() =>
                              updateCartItemQuantity(item.id, item.quantity - 1)
                            }
                          >
                            −
                          </button>
                          <span aria-live='polite'>{item.quantity}</span>
                          <button
                            type='button'
                            aria-label='Tăng số lượng'
                            disabled={item.quantity >= item.stock}
                            onClick={() =>
                              updateCartItemQuantity(item.id, item.quantity + 1)
                            }
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td data-label='Thành tiền' className={styles.lineTotal}>
                        {formatMoney(item.price * item.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className={styles.cartActions}>
                <Link to='/shop'>Tiếp tục mua sắm</Link>
                <Button
                  type='button'
                  variant='secondary'
                  size='compact'
                  className={styles.clearButton}
                  content={
                    <>
                      <FiTrash2 aria-hidden='true' /> Xóa giỏ hàng
                    </>
                  }
                  onClick={clearCart}
                />
              </div>
            </section>
            <aside
              className={styles.summaryColumn}
              aria-label='Tổng tiền giỏ hàng'
            >
              <div className={styles.summary}>
                <h2>Tổng giỏ hàng</h2>
                <dl>
                  <div>
                    <dt>Tạm tính</dt>
                    <dd>{formatMoney(total)}</dd>
                  </div>
                  <div className={styles.grandTotal}>
                    <dt>Tổng cộng</dt>
                    <dd>{formatMoney(total)}</dd>
                  </div>
                </dl>
                <Button
                  type='button'
                  className={styles.checkoutButton}
                  content='Tiến hành thanh toán'
                  onClick={() => navigate('/checkout')}
                />
                <Button
                  type='button'
                  variant='secondary'
                  className={styles.continueButton}
                  content='Tiếp tục mua sắm'
                  onClick={() => navigate('/shop')}
                />
              </div>
              <div className={styles.storageNote}>
                <FiShoppingBag aria-hidden='true' />
                <p>
                  Giỏ hàng của bạn
                  <small>
                    Dữ liệu giỏ hàng chỉ chia sẻ trong cùng một trình duyệt.
                  </small>
                </p>
              </div>
            </aside>
          </div>
        ) : (
          <section className={styles.empty}>
            <FiShoppingBag aria-hidden='true' />
            <h2>Giỏ hàng của bạn đang trống.</h2>
            <p>Khám phá sản phẩm và thêm những món bạn yêu thích vào giỏ.</p>
            <Button
              type='button'
              content='Tiếp tục mua sắm'
              onClick={() => navigate('/shop')}
            />
          </section>
        )}
      </main>
      <MyFooter />
    </>
  );
}
