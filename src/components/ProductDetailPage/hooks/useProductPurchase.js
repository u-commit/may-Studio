import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
/** Quản lý trạng thái và thao tác sản phẩm purchase cho component. */
export default function useProductPurchase({ product, details }) {
  const navigate = useNavigate();
  const {
    activeVariants,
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
    addToCart,
  } = details;
  const [quantity, setQuantity] = useState(1);
  const description = product.description?.trim();
  const requiresVariant = activeVariants.length > 0;
  const canAddToCart =
    stock > 0 && (!requiresVariant || Boolean(selectedVariant));
  /** Thêm selected số lượng. */
  function addSelectedQuantity() {
    if (canAddToCart) addToCart(Math.min(quantity, stock));
  }
  /** Thực hiện chức năng checkout now. */
  function checkoutNow() {
    if (canAddToCart && addToCart(Math.min(quantity, stock)))
      navigate('/checkout');
  }
  return {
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
  };
}
