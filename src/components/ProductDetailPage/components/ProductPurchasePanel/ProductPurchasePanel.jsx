import useProductPurchase from '../../hooks/useProductPurchase.js';
import Button from '@components/Button/Button';
import { CiHeart } from 'react-icons/ci';
import { getColorHex } from '@/apis/productVariantsService';
import useWishlist from '@/hooks/useWishlist';
import { toggleWishlistItem } from '@/utils/wishlistStore';
import styles from './styles.module.scss';
const {
  cartActions,
  cartButton,
  container,
  colorOption,
  colorOptions,
  inStock,
  optionGroup,
  outOfStock,
  productName,
  productPrice,
  purchaseDivider,
  purchaseAction,
  quantityControl,
  quantityValue,
  selectedOption,
  sizeOption,
  sizeOptions,
  stockStatus,
  summary,
  variantLabel,
} = styles;
function ProductPurchasePanel({ product, details }) {
  const {
    allVariants,
    availableColors,
    currentColor,
    sizes,
    selectedVariant,
    chooseColor,
    chooseSize,
    displayPrice,
    regularPrice,
    stock,
    formatPrice,
    quantity,
    setQuantity,
    description,
    requiresVariant,
    canAddToCart,
    addSelectedQuantity,
    checkoutNow,
  } = useProductPurchase({
    product,
    details,
  });
  const { items: wishlistItems } = useWishlist();
  const productId = String(product.id ?? product._id ?? '');
  const isFavorite = wishlistItems.some((item) => String(item.productId) === productId);

  return (
    <section className={container}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <h1 className={productName}>{product.name}</h1>
        <button
          type='button'
          onClick={() => toggleWishlistItem({
            productId,
            name: product.name,
            image: selectedVariant?.image || product.images?.[0] || '',
            variantId: selectedVariant?.id ?? '',
            price: displayPrice,
            stock,
            color: selectedVariant?.color?.name ?? '',
            size: selectedVariant?.size ?? '',
            sku: selectedVariant?.sku ?? '',
          })}
          aria-label={isFavorite ? 'Bỏ yêu thích' : 'Yêu thích'}
          aria-pressed={isFavorite}
          style={{ border: 0, background: 'transparent', cursor: 'pointer', fontSize: 26, color: isFavorite ? '#c45b65' : 'inherit' }}
        >
          <CiHeart />
        </button>
      </div>
      <p className={productPrice}>
        {regularPrice > displayPrice && <del>{formatPrice(regularPrice)} </del>}
        {formatPrice(displayPrice)}
      </p>
      <div className={summary}>
        {description ? (
          <p>{description}</p>
        ) : (
          <p>
            Thiết kế chỉn chu, dễ kết hợp trong nhiều dịp. Chất liệu và phom
            dáng được chọn để mang lại cảm giác thoải mái khi sử dụng hằng ngày.
          </p>
        )}
      </div>

      {availableColors.length > 0 && (
        <div className={optionGroup}>
          <span className={variantLabel}>
            Màu sắc: {currentColor || 'Chưa chọn'}
          </span>
          <div className={colorOptions} aria-label='Chọn màu sắc'>
            {availableColors.map((variant) => {
              const colorName = variant.color.name;
              return (
                <button
                  key={colorName}
                  type='button'
                  className={`${colorOption} ${currentColor === colorName ? selectedOption : ''}`}
                  style={{
                    '--product-color':
                      variant.color.hex || getColorHex(colorName),
                    opacity: allVariants.some(
                      (item) =>
                        item.color?.name === colorName &&
                        (item.isActive ?? item.status === 'active') &&
                        Number(item.stock) > 0
                    )
                      ? 1
                      : 0.45,
                  }}
                  onClick={() => chooseColor(colorName)}
                  aria-label={colorName}
                  aria-pressed={currentColor === colorName}
                  title={colorName}
                />
              );
            })}
          </div>
        </div>
      )}

      {sizes.length > 0 && (
        <div className={optionGroup}>
          <div className={variantLabel}>
            <span>
              Kích cỡ{selectedVariant?.size ? `: ${selectedVariant.size}` : ''}
            </span>
          </div>
          <div className={sizeOptions} aria-label='Chọn kích cỡ'>
            {sizes.map((size) => (
              <button
                key={size}
                type='button'
                className={`${sizeOption} ${selectedVariant?.size === size ? selectedOption : ''}`}
                onClick={() => chooseSize(size)}
                aria-pressed={selectedVariant?.size === size}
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
        </div>
      )}

      <p className={`${stockStatus} ${canAddToCart ? inStock : outOfStock}`}>
        {!selectedVariant && requiresVariant
          ? 'Vui lòng chọn màu sắc hoặc kích cỡ'
          : stock > 0
            ? `Còn ${stock} sản phẩm`
            : 'Sản phẩm hiện đã hết hàng'}
      </p>

      <div className={cartActions}>
        <div className={quantityControl} aria-label='Số lượng sản phẩm'>
          <button
            type='button'
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            aria-label='Giảm số lượng'
            disabled={quantity <= 1 || !canAddToCart}
          >
            −
          </button>
          <span className={quantityValue}>
            {Math.min(quantity, Math.max(stock, 1))}
          </span>
          <button
            type='button'
            onClick={() => setQuantity((value) => Math.min(stock, value + 1))}
            aria-label='Tăng số lượng'
            disabled={quantity >= stock || !canAddToCart}
          >
            +
          </button>
        </div>
        <Button
          content='Thêm vào giỏ hàng'
          variant='primary'
          className={cartButton}
          onClick={addSelectedQuantity}
          disabled={!canAddToCart}
        />
      </div>
      <div className={purchaseDivider}>
        <span>HOẶC</span>
      </div>
      <Button
        content='Thanh toán ngay'
        variant='primary'
        className={purchaseAction}
        onClick={checkoutNow}
        disabled={!canAddToCart}
      />
    </section>
  );
}
export default ProductPurchasePanel;
