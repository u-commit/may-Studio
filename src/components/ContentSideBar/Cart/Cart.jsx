import { useContext, useEffect, useMemo, useState } from 'react';
import styles from './styles.module.scss';
import { CiShoppingCart } from 'react-icons/ci';
import HeaderSideBar from '../components/HeaderSideBar/HeaderSideBar';
import ItemProduct from '../components/itemProduct/itemProduct';
import Button from '../../Button/Button';
import { SideBarContext } from '@/contexts/SideBarContext.js';
import { CART_EVENT, getCartItems, syncCart } from '@/utils/cartStore';
import { useNavigate } from 'react-router-dom';
import useProducts from '@/hooks/useProducts';
import useStorefrontVariants from '@components/ProductItem/useStorefrontVariants';

function formatPrice(value) {
  return `${(Number(value) || 0).toLocaleString('vi-VN')} ₫`;
}

function Cart() {
  const { container, boxIcon, title, emptyCart, cartItems, subtotal } = styles;
  const [items, setItems] = useState(getCartItems);
  const { setIsOpen } = useContext(SideBarContext);
  const navigate = useNavigate();
  const { products } = useProducts();
  const variantsByProductId = useStorefrontVariants(products);
  const [messages, setMessages] = useState([]);
  useEffect(() => {
    if (products.length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMessages(syncCart([...variantsByProductId.values()].flat()));
      setItems(getCartItems());
    }
  }, [products, variantsByProductId]);
  const total = useMemo(
    () => items.reduce((sum, item) => sum + (Number(item.price) || 0) * item.quantity, 0),
    [items]
  );

  useEffect(() => {
    const refresh = (event) => setItems(Array.isArray(event.detail) ? event.detail : getCartItems());
    const handleStorage = (event) => {
      if (event.key === 'may-studio-cart' || event.key === null) setItems(getCartItems());
    };
    window.addEventListener(CART_EVENT, refresh);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(CART_EVENT, refresh);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const continueShopping = () => setIsOpen(false);
  const openCartPage = () => { setIsOpen(false); navigate('/cart'); };
  const checkout = () => { setIsOpen(false); navigate('/checkout'); };

  return (
    <div className={container}>
      <div>
        <HeaderSideBar
          icon={<CiShoppingCart style={{ fontSize: '30px' }} />}
          title={`Giỏ hàng (${items.reduce((sum, item) => sum + item.quantity, 0)})`}
        />
        {items.length === 0 ? (
          <p className={emptyCart}>Giỏ hàng của bạn đang trống.</p>
        ) : (
          <div className={cartItems}>
            {items.map((item) => <ItemProduct key={item.id} item={item} />)}
          </div>
        )}
        {messages.map((message) => <p role='status' key={message}>{message}</p>)}
      </div>
      <div>
        <div className={title}>
          <p>Tạm tính:</p>
          <p className={subtotal}>{formatPrice(total)}</p>
        </div>
        <div className={boxIcon}>
          {items.length > 0 && <Button content='Thanh toán' onClick={checkout} />}
          <Button content='Xem giỏ hàng' onClick={openCartPage} />
          <Button content='Tiếp tục mua sắm' isPrimary={false} onClick={continueShopping} />
        </div>
      </div>
    </div>
  );
}

export default Cart;
