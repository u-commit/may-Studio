import { useContext } from 'react';
import styles from './styles.module.scss';
import { CiShoppingCart } from 'react-icons/ci';
import HeaderSideBar from '../components/HeaderSideBar/HeaderSideBar';
import ItemProduct from '../components/itemProduct/itemProduct';
import Button from '../../Button/Button';
import { SideBarContext } from '@/contexts/SideBarContext.js';
import { useNavigate } from 'react-router-dom';
import useCart from '@/hooks/useCart';

function formatPrice(value) {
  return `${(Number(value) || 0).toLocaleString('vi-VN')} ₫`;
}

function Cart() {
  const { container, boxIcon, title, emptyCart, cartItems, subtotal } = styles;
  const { items, total, count, messages } = useCart();
  const { setIsOpen } = useContext(SideBarContext);
  const navigate = useNavigate();

  const continueShopping = () => setIsOpen(false);
  const openCartPage = () => {
    setIsOpen(false);
    navigate('/cart');
  };
  const checkout = () => {
    setIsOpen(false);
    navigate('/checkout');
  };

  return (
    <div className={container}>
      <div>
        <HeaderSideBar
          icon={<CiShoppingCart style={{ fontSize: '30px' }} />}
          title={`Giỏ hàng (${count})`}
        />
        {items.length === 0 ? (
          <p className={emptyCart}>Giỏ hàng của bạn đang trống.</p>
        ) : (
          <div className={cartItems}>
            {items.map((item) => (
              <ItemProduct key={item.id} item={item} />
            ))}
          </div>
        )}
        {messages.map((message) => (
          <p role='status' key={message}>
            {message}
          </p>
        ))}
      </div>
      <div>
        <div className={title}>
          <p>Tạm tính:</p>
          <p className={subtotal}>{formatPrice(total)}</p>
        </div>
        <div className={boxIcon}>
          {items.length > 0 && (
            <Button content='Thanh toán' onClick={checkout} />
          )}
          <Button content='Xem giỏ hàng' onClick={openCartPage} />
          <Button
            content='Tiếp tục mua sắm'
            isPrimary={false}
            onClick={continueShopping}
          />
        </div>
      </div>
    </div>
  );
}

export default Cart;
