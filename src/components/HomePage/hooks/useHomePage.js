import { useMemo, useState } from 'react';
import useProducts from '@/hooks/useProducts';
import useStorefrontVariants from '../../ProductItem/useStorefrontVariants';
import { getSellingInfo } from '@/utils/sellingInfo';
/** Lấy danh mục tên. */
function getCategoryName(product) {
  const category = product.category ?? product.categoryName ?? product.type;
  if (typeof category === 'string') return category;
  return category?.name ?? category?.title ?? '';
}
/** Quản lý trạng thái và thao tác home trang cho component. */
export default function useHomePage() {
  const { products: listProducts, loading, slow } = useProducts();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const variantsByProductId = useStorefrontVariants(listProducts);
  const categories = useMemo(
    () => [
      ...new Set(
        listProducts
          .filter(
            (product) =>
              product.status !== 'draft' &&
              getSellingInfo(variantsByProductId.get(String(product.id)))
                .inStock
          )
          .map(getCategoryName)
          .filter(Boolean)
      ),
    ],
    [listProducts, variantsByProductId]
  );
  const filteredProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('vi');
    return listProducts.filter((product) => {
      if (product.status === 'draft') return false;
      const searchableText =
        `${product.name ?? ''} ${product.description ?? ''} ${getCategoryName(product)} ${product.manufacturer?.name ?? product.manufacturer ?? ''}`.toLocaleLowerCase(
          'vi'
        );
      const matchesSearch = searchableText.includes(query);
      const matchesCategory =
        category === 'all' || getCategoryName(product) === category;
      return matchesSearch && matchesCategory;
    });
  }, [listProducts, search, category]);
  const hasSearch = Boolean(search.trim());
  const showFeaturedBanner = category === 'all' && !hasSearch;
  /** Thực hiện chức năng apply tìm kiếm. */
  function applySearch(nextSearch, nextCategory) {
    setSearch(nextSearch);
    setCategory(nextCategory);
    window.setTimeout(() => {
      document.getElementById('product-list')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 0);
  }
  return {
    listProducts,
    loading,
    slow,
    search,
    category,
    variantsByProductId,
    categories,
    filteredProducts,
    hasSearch,
    showFeaturedBanner,
    applySearch,
  };
}
