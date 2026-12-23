import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import styles from './styles.module.scss';
const { imageLink, priceBlock, titleLink } = styles;
import { LiaShoppingBagSolid, LiaEyeSolid } from 'react-icons/lia';
import { CiHeart } from 'react-icons/ci';
import { TfiReload } from 'react-icons/tfi';
import { SideBarContext } from '@/contexts/SideBarContext.js';
import { addCartItem } from '@/utils/cartStore';
import useWishlist from '@/hooks/useWishlist';
import { toggleWishlistItem } from '@/utils/wishlistStore';
function formatPrice(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `${amount.toLocaleString('vi-VN')} ₫` : '—';
}

function ProductItem({
  src,
  PrevSrc,
  prevSrc,
  name,
  price: ignoredLegacyPrice,
  variants = [],
  details = {},
}) {
  const previewSrc = PrevSrc ?? prevSrc;
  const {
    productCard,
    boxImg,
    showImgWhenHover,
    showFncWhenHover,
    boxIcon,
    title,
    Price,
  } = styles;
  const { setIsOpen, setType } = useContext(SideBarContext);
  const { items: wishlistItems } = useWishlist();
  const activeVariants = variants.filter(
    (variant) => variant.status === 'active'
  );
  const firstAvailableVariant =
    activeVariants.find((variant) => Number(variant.stock) > 0) ??
    activeVariants[0];
  const [selectedVariantId] = useState(
    firstAvailableVariant?.id ?? ''
  );
  const selectedVariant =
    activeVariants.find((variant) => variant.id === selectedVariantId) ??
    firstAvailableVariant;
  const image = selectedVariant?.image || src;
  const productHref = `/product/${encodeURIComponent(
    details.id ?? details._id ?? details.productId ?? ''
  )}`;
  const salePrice = Number(selectedVariant?.salePrice) || 0;
  const displayPrice =
    salePrice > 0 ? salePrice : (Number(selectedVariant?.price) || 0);
  const stock = Math.max(0, Number(selectedVariant?.stock) || 0);
  const productId = String(details.id ?? details._id ?? details.productId ?? '');
  const isFavorite = wishlistItems.some((item) => String(item.productId) === productId);

  function addToCart() {
    const productId = String(
      details?.id ?? details?._id ?? details?.productId ?? ''
    );
    const saved = addCartItem({
      id: String(selectedVariant?.id ?? productId),
      productId,
      variantId: selectedVariant?.id ?? '',
      name,
      image,
      price: displayPrice,
      stock,
      color: selectedVariant?.color?.name ?? details.color ?? '',
      size: selectedVariant?.size ?? '',
      sku: selectedVariant?.sku ?? details.sku ?? '',
    });

    if (saved) {
      setType('cart');
      setIsOpen(true);
    }
  }

  void ignoredLegacyPrice;

  return (
    <article className={productCard}>
      <div className={boxImg}>
        <Link
          to={productHref}
          className={imageLink}
          aria-label={`Xem chi tiết ${name}`}
        >
          <img src={image} alt={name} />
          {previewSrc && (
            <img src={previewSrc} alt='' className={showImgWhenHover} />
          )}
        </Link>
        <div className={showFncWhenHover}>
          <button
            type='button'
            className={boxIcon}
            onClick={addToCart}
            aria-label='Thêm vào giỏ'
            disabled={stock <= 0}
          >
            <LiaShoppingBagSolid />
          </button>
          <button
            type='button'
            className={boxIcon}
            onClick={() => toggleWishlistItem({
              productId,
              name,
              image,
              variantId: selectedVariant?.id ?? '',
              price: displayPrice,
              stock,
              color: selectedVariant?.color?.name ?? details.color ?? '',
              size: selectedVariant?.size ?? '',
              sku: selectedVariant?.sku ?? details.sku ?? '',
            })}
            aria-label={isFavorite ? 'Bỏ yêu thích' : 'Yêu thích'}
            aria-pressed={isFavorite}
          >
            <CiHeart style={isFavorite ? { color: '#c45b65', fill: '#c45b65' } : undefined} />
          </button>
          <div className={boxIcon}>
            <TfiReload />
          </div>
          <Link to={productHref} className={boxIcon} aria-label={`Xem nhanh ${name}`}>
            <LiaEyeSolid />
          </Link>
        </div>
      </div>
      <div className={title}>
        <Link to={productHref} className={titleLink}>
          {name}
        </Link>
      </div>
      <div className={priceBlock}>
        <span className={Price}>{stock > 0 ? formatPrice(displayPrice) : 'Hết hàng'}</span>
      </div>
    </article>
  );
}

export default ProductItem;
