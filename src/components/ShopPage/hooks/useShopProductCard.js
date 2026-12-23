import { useContext, useState } from 'react';
import { SideBarContext } from '@/contexts/SideBarContext.js';
import { addCartItem } from '@/utils/cartStore';
import { getColorHex } from '@/apis/productVariantsService';
import useWishlist from '@/hooks/useWishlist';
import { toggleWishlistItem } from '@/utils/wishlistStore';
import {
  formatShopPrice,
  getActiveShopVariants,
  getShopCategoryName,
  getShopProductId,
} from './shopHelpers';

/** Quản lý trạng thái và thao tác shop sản phẩm card cho component. */
export default function useShopProductCard(product, variants = []) {
  const { setIsOpen, setType } = useContext(SideBarContext);
  const { items: wishlistItems } = useWishlist();
  const activeVariants = getActiveShopVariants(variants);
  const initialVariant =
    activeVariants.find((variant) => Number(variant.stock) > 0) ??
    activeVariants[0];
  const [selectedVariantId, setSelectedVariantId] = useState(
    initialVariant?.id ?? ''
  );
  const selectedVariant =
    variants.find((variant) => variant.id === selectedVariantId) ??
    initialVariant;
  const availableColors = [
    ...new Map(
      variants
        .filter((variant) => variant.color?.name)
        .map((variant) => [variant.color.name.toLocaleLowerCase('vi'), variant])
    ).values(),
  ];
  const currentColor = selectedVariant?.color?.name ?? '';
  const availableSizes = currentColor
    ? variants.filter((variant) => variant.color?.name === currentColor)
    : variants;
  const sizes = [...new Set(availableSizes.map((variant) => variant.size).filter(Boolean))];
  const image = selectedVariant?.image || product.images?.[0] || '';
  const salePrice = Number(selectedVariant?.salePrice) || 0;
  const regularPrice = Number(selectedVariant?.price) || 0;
  const displayPrice = salePrice > 0 ? salePrice : regularPrice;
  const manufacturer = product.manufacturer || getShopCategoryName(product);
  const isSelectedActive = Boolean(selectedVariant?.isActive ?? selectedVariant?.status === 'active');
  const stock = isSelectedActive ? Math.max(0, Number(selectedVariant?.stock) || 0) : 0;

  /** Chọn màu sắc. */
  function chooseColor(colorName) {
    const options = variants.filter(
      (variant) => variant.color?.name === colorName
    );
    const next =
      options.find((variant) => variant.size === selectedVariant?.size && (variant.isActive ?? variant.status === 'active') && Number(variant.stock) > 0) ??
      options.find((variant) => (variant.isActive ?? variant.status === 'active') && Number(variant.stock) > 0) ??
      options[0];
    if (next) setSelectedVariantId(next.id);
  }

  /** Chọn kích cỡ. */
  function chooseSize(size) {
    const next = availableSizes.find((variant) => variant.size === size);
    if (next) setSelectedVariantId(next.id);
  }

  /** Thêm to giỏ hàng. */
  function addToCart(quantity = 1) {
    const saved = addCartItem({
      id: String(selectedVariant?.id ?? product.id),
      productId: getShopProductId(product),
      variantId: selectedVariant?.id ?? '',
      name: product.name,
      image,
      price: displayPrice,
      stock,
      color: selectedVariant?.color?.name ?? '',
      size: selectedVariant?.size ?? '',
      sku: selectedVariant?.sku ?? '',
    }, quantity);
    if (saved) {
      setType('cart');
      setIsOpen(true);
    }
    return saved;
  }

  const productId = getShopProductId(product);
  const isFavorite = wishlistItems.some((item) => String(item.productId) === String(productId));

  /** Bật hoặc tắt favorite. */
  function toggleFavorite() {
    toggleWishlistItem({
      productId,
      name: product.name,
      image,
      variantId: selectedVariant?.id ?? '',
      price: displayPrice,
      stock,
      color: selectedVariant?.color?.name ?? '',
      size: selectedVariant?.size ?? '',
      sku: selectedVariant?.sku ?? '',
    });
  }

  return {
    activeVariants,
    allVariants: variants,
    availableColors,
    getColorHex,
    currentColor,
    sizes,
    selectedVariant,
    image,
    salePrice,
    regularPrice,
    displayPrice,
    manufacturer,
    stock,
    formatPrice: formatShopPrice,
    chooseColor,
    chooseSize,
    addToCart,
    isFavorite,
    toggleFavorite,
  };
}
