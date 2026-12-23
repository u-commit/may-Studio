import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { CiHeart } from 'react-icons/ci';
import { IoIosClose } from 'react-icons/io';
import HeaderSideBar from '../components/HeaderSideBar/HeaderSideBar';
import Button from '../../Button/Button';
import { SideBarContext } from '@/contexts/SideBarContext.js';
import useWishlist from '@/hooks/useWishlist';
import { removeWishlistItem } from '@/utils/wishlistStore';
import { addCartItem } from '@/utils/cartStore';
import styles from './styles.module.scss';

const formatPrice = (value) =>
  `${(Number(value) || 0).toLocaleString('vi-VN')} ₫`;

function WhishList() {
  const {
    container,
    boxIcon,
    itemsList,
    item,
    itemImage,
    itemInfo,
    itemName,
    itemDetails,
    removeButton,
    emptyState,
    itemActions,
  } = styles;
  const { items, refresh } = useWishlist();
  const { setIsOpen, setType } = useContext(SideBarContext);

  function addItemToCart(savedItem) {
    const added = addCartItem({
      id: savedItem.variantId,
      variantId: savedItem.variantId,
      productId: savedItem.productId,
      name: savedItem.name,
      image: savedItem.image,
      price: savedItem.price,
      stock: savedItem.stock,
      color: savedItem.color,
      size: savedItem.size,
      sku: savedItem.sku,
    });
    if (added) {
      setType('cart');
      setIsOpen(true);
    }
  }

  function addAllToCart() {
    let addedAny = false;
    items.forEach((savedItem) => {
      if (Number(savedItem.stock) > 0 && savedItem.variantId) {
        addedAny =
          addCartItem({
            id: savedItem.variantId,
            variantId: savedItem.variantId,
            productId: savedItem.productId,
            name: savedItem.name,
            image: savedItem.image,
            price: savedItem.price,
            stock: savedItem.stock,
            color: savedItem.color,
            size: savedItem.size,
            sku: savedItem.sku,
          }) || addedAny;
      }
    });
    if (addedAny) {
      setType('cart');
      setIsOpen(true);
    }
  }

  return (
    <div className={container}>
      <div>
        <HeaderSideBar
          icon={<CiHeart style={{ fontSize: '30px' }} />}
          title={`Sản phẩm yêu thích `}
        />
        {items.length === 0 ? (
          <p className={emptyState}> sản phẩm yêu thích </p>
        ) : (
          <div className={itemsList}>
            {items.map((savedItem) => (
              <article className={item} key={savedItem.productId}>
                <Link
                  to={`/product/${encodeURIComponent(savedItem.productId)}`}
                  onClick={() => setIsOpen(false)}
                >
                  {savedItem.image ? (
                    <img
                      className={itemImage}
                      src={savedItem.image}
                      alt={savedItem.name}
                    />
                  ) : (
                    <div className={itemImage}>MÂY</div>
                  )}
                </Link>
                <div className={itemInfo}>
                  <Link
                    className={itemName}
                    to={`/product/${encodeURIComponent(savedItem.productId)}`}
                    onClick={() => setIsOpen(false)}
                  >
                    {savedItem.name}
                  </Link>
                  {(savedItem.color || savedItem.size) && (
                    <span className={itemDetails}>
                      {[savedItem.color, savedItem.size]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  )}
                  <span className={itemDetails}>
                    {formatPrice(savedItem.price)}
                  </span>
                  <div className={itemActions}>
                    <Button
                      content={
                        Number(savedItem.stock) > 0
                          ? 'Thêm vào giỏ'
                          : 'Hết hàng'
                      }
                      onClick={() => addItemToCart(savedItem)}
                      disabled={
                        !savedItem.variantId || Number(savedItem.stock) <= 0
                      }
                    />
                  </div>
                </div>
                <button
                  className={removeButton}
                  type='button'
                  onClick={() => {
                    removeWishlistItem(savedItem.productId);
                    refresh();
                  }}
                  aria-label={`Bỏ ${savedItem.name} khỏi yêu thích`}
                >
                  <IoIosClose />
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
      {items.length > 0 && (
        <div className={boxIcon}>
          <Button content='Thêm tất cả vào giỏ' onClick={addAllToCart} />
          <Button
            content='Tiếp tục mua sắm'
            isPrimary={false}
            onClick={() => setIsOpen(false)}
          />
        </div>
      )}
    </div>
  );
}

export default WhishList;
