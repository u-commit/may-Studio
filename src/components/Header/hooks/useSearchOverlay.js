import { useEffect, useMemo, useState } from 'react';
import { getProductVariants } from '../../../apis/productVariantsService.js';
import { getSellingInfo } from '../../../utils/sellingInfo.js';
/** Lấy danh mục tên. */
function getCategoryName(product) {
  const value = product.category ?? product.categoryName ?? product.type;
  if (typeof value === 'string') return value;
  return value?.name ?? value?.title ?? '';
}
/** Lấy sản phẩm hình ảnh. */
function getProductImage(product) {
  const image = product.images?.[0] ?? product.imageUrl ?? product.image;
  return typeof image === 'string' ? image : (image?.url ?? image?.src ?? '');
}
/** Quản lý trạng thái và thao tác tìm kiếm overlay cho component. */
export default function useSearchOverlay({
  open,
  products,
  categories,
  currentSearch,
  currentCategory,
  onClose,
  onSearch,
}) {
  const [query, setQuery] = useState(currentSearch);
  const [category, setCategory] = useState(currentCategory);
  const [showAllCategories, setShowAllCategories] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    /** Xử lý key down. */
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);
  const categoryCards = useMemo(() => {
    const variants = getProductVariants(products);
    const variantsById = new Map();
    variants.forEach((variant) => {
      const id = String(variant.productId);
      const grouped = variantsById.get(id) ?? [];
      grouped.push(variant);
      variantsById.set(id, grouped);
    });
    const sellableProducts = products.filter(
      (product) =>
        product.status !== 'draft' &&
        getSellingInfo(variantsById.get(String(product.id))).inStock
    );
    const productsByCategory = new Map();
    sellableProducts.forEach((product) => {
      const name = getCategoryName(product);
      const grouped = productsByCategory.get(name) ?? [];
      grouped.push(product);
      productsByCategory.set(name, grouped);
    });
    const items = [
      {
        name: 'Tất cả',
        value: 'all',
        count: sellableProducts.length,
        image: getProductImage(sellableProducts[0] ?? {}),
      },
    ];
    categories.forEach((name) => {
      const categoryProducts = productsByCategory.get(name) ?? [];
      items.push({
        name,
        value: name,
        count: categoryProducts.length,
        image: getProductImage(categoryProducts[0] ?? {}),
      });
    });
    return items;
  }, [categories, products]);
  /** Gửi. */
  function submit(event) {
    event.preventDefault();
    onSearch(query, category);
  }
  /** Thực hiện chức năng tìm kiếm trending. */
  function searchTrending(term) {
    onSearch(term, category);
  }
  const visibleCategories = showAllCategories
    ? categoryCards
    : categoryCards.slice(0, 3);
  return {
    query,
    setQuery,
    category,
    setCategory,
    showAllCategories,
    setShowAllCategories,
    categoryCards,
    submit,
    searchTrending,
    visibleCategories,
  };
}
