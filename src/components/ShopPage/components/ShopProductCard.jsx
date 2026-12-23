import Button from '@components/Button/Button';
import { Link } from 'react-router-dom';
import { LiaShoppingBagSolid, LiaEyeSolid } from 'react-icons/lia';
import { CiHeart } from 'react-icons/ci';
import { TfiReload } from 'react-icons/tfi';
import useShopProductCard from '../hooks/useShopProductCard';
import styles from './styles.module.scss';

const { variantRow: variantRowClass, colorDot: colorDotClass } = styles;
const {
  addToCartButton,
  imageActions,
  imagePlaceholder,
  listCard,
  manufacturer: manufacturerClass,
  price,
  priceLine,
  productCard,
  productImage,
  productImageLink,
  productInfo,
  productName,
  productNameLink,
  selectedSize,
  sizeChip,
  sizeOptions,
} = styles;
function ShopProductCard({ product, variants, listView }) {
  const productHref = `/product/${encodeURIComponent(product.id)}`;
  const {
    image,
    displayPrice,
    manufacturer,
    stock,
    sizes,
    availableColors,
    allVariants,
    getColorHex,
    selectedVariant,
    chooseSize,
    chooseColor,
    formatPrice,
    addToCart,
    isFavorite,
    toggleFavorite,
  } = useShopProductCard(product, variants);

  return (
    <article className={`${productCard} ${listView ? listCard : ''}`}>
      <div className={productImage}>
        <Link
          to={productHref}
          className={productImageLink}
          aria-label={`Xem chi tiết ${product.name}`}
        >
          {image ? (
            <img src={image} alt={product.name} loading='lazy' />
          ) : (
            <span className={imagePlaceholder}>MÂY STUDIO</span>
          )}
        </Link>
        <div className={imageActions} aria-label='Thao tác sản phẩm'>
          <button
            type='button'
            onClick={addToCart}
            aria-label='Thêm vào giỏ'
            disabled={stock <= 0}
          >
            <LiaShoppingBagSolid />
          </button>
          <button type='button' onClick={toggleFavorite} aria-label={isFavorite ? 'Bỏ yêu thích' : 'Yêu thích'} aria-pressed={isFavorite}>
            <CiHeart style={isFavorite ? { color: '#c45b65', fill: '#c45b65' } : undefined} />
          </button>
          <button type='button' aria-label='So sánh'>
            <TfiReload />
          </button>
          <Link to={productHref} aria-label={`Xem nhanh ${product.name}`}>
            <LiaEyeSolid />
          </Link>
        </div>
      </div>
      <div className={productInfo}>
        <div className={variantRowClass}>
          {availableColors.length > 0 && (
            <div className={sizeOptions} aria-label='Màu sắc'>
              {availableColors.map((variant) => {
                const name = variant.color?.name ?? variant.color;
                const colorStock = allVariants.some(
                  (item) =>
                    (item.isActive ?? item.status === 'active') &&
                    (item.color?.name ?? item.color) === name &&
                    Number(item.stock) > 0
                );
                return (
                  <button
                    key={name}
                    type='button'
                    className={colorDotClass}
                    onClick={() => chooseColor(name)}
                    title={name}
                    aria-label={name}
                    aria-pressed={selectedVariant?.color?.name === name}
                    style={{
                      opacity: colorStock ? 1 : 0.45,
                      backgroundColor: variant.color?.hex || getColorHex(name),
                    }}
                  />
                );
              })}
            </div>
          )}
          {sizes.length > 0 && (
            <div className={sizeOptions} aria-label='Kích cỡ'>
              {sizes.map((size) => (
                <button
                  key={size}
                  type='button'
                  className={`${sizeChip} ${selectedVariant?.size === size ? selectedSize : ''}`}
                  aria-pressed={selectedVariant?.size === size}
                  onClick={() => chooseSize(size)}
                  style={{
                    opacity: allVariants.some(
                      (item) =>
                        item.size === size &&
                        (item.isActive ?? item.status === 'active') &&
                        Number(item.stock) > 0
                    )
                      ? 1
                      : 0.45,
                  }}
                >
                  {size}
                </button>
              ))}
            </div>
          )}
        </div>
        <h2 className={productName}>
          <Link
            to={productHref}
            className={productNameLink}
          >
            {product.name}
          </Link>
        </h2>
        {manufacturer && <p className={manufacturerClass}>{manufacturer}</p>}
        <div className={priceLine}>
          <span className={price}>
            {stock > 0 ? formatPrice(displayPrice) : 'Hết hàng'}
          </span>
        </div>
        <Button
          content={stock <= 0 ? 'Hết Hàng' : 'Thêm Giỏ Hàng'}
          variant='primary'
          className={addToCartButton}
          onClick={addToCart}
          disabled={stock <= 0}
        />
      </div>
    </article>
  );
}

export default ShopProductCard;
