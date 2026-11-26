import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ItemProduct from '../ContentSideBar/components/itemProduct/itemProduct.jsx';
import MyHeader from '../Header/Header.jsx';
import MyFooter from '../Footer/Footer.jsx';
import Button from '../Button/Button.jsx';
import useProducts from '../../hooks/useProducts.js';
import useStorefrontVariants from '../ProductItem/useStorefrontVariants.js';
import { CART_EVENT, getCartItems, syncCart } from '../../utils/cartStore.js';
import styles from './styles.module.scss';

export default function CartPage() {
  const { products } = useProducts();
  const variantsByProductId = useStorefrontVariants(products);
  const [items, setItems] = useState(getCartItems);
  const [messages, setMessages] = useState([]);
  const navigate = useNavigate();
  const allVariants = useMemo(() => [...variantsByProductId.values()].flat(), [variantsByProductId]);
  useEffect(() => {
    if (!products.length) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMessages(syncCart(allVariants));
    setItems(getCartItems());
  }, [products, allVariants]);
  useEffect(() => {
    const refresh = (event) => setItems(Array.isArray(event.detail) ? event.detail : getCartItems());
    window.addEventListener(CART_EVENT, refresh);
    return () => window.removeEventListener(CART_EVENT, refresh);
  }, []);
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return <><MyHeader products={products} /><main className={styles.page}><h1>Giỏ hàng</h1>{messages.map((message) => <p role='status' key={message}>{message}</p>)}{items.length ? <>{items.map((item) => <ItemProduct key={item.id} item={item} />)}<p>Tạm tính: {total.toLocaleString('vi-VN')} ₫</p><Button type='button' content='Tiến hành thanh toán' onClick={() => navigate('/checkout')} /></> : <p>Giỏ hàng của bạn đang trống. <Link to='/shop'>Tiếp tục mua sắm</Link></p>}</main><MyFooter /></>;
}
