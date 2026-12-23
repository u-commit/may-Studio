import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import useProducts from '@/hooks/useProducts';
import useStorefrontVariants from '@components/ProductItem/useStorefrontVariants';
import {
  getShopCategoryName,
  parseShopQuery,
  buildShopQuery,
  getVisibleShopProducts,
} from './shopHelpers';
import { getSellingInfo } from '@/utils/sellingInfo';

/** Quản lý trạng thái và thao tác shop trang cho component. */
export default function useShopPage() {
  const { products, loading, error, stale, slow, retry } = useProducts();
  const loadError = error?.message ?? '';
  const [searchParams, setSearchParams] = useSearchParams();
  const [layout, setLayout] = useState('grid');
  const [itemsPerPage, setItemsPerPage] = useState(8);
  const variantsByProductId = useStorefrontVariants(products);
  const allVariants = useMemo(() => [...variantsByProductId.values()].flat().filter((variant) => variant.isActive ?? variant.status === 'active'), [variantsByProductId]);
  const sizes = useMemo(() => [...new Set(allVariants.map((variant) => variant.size).filter(Boolean))], [allVariants]);
  const categories = useMemo(() => [...new Set(products.filter((product) => product.status !== 'draft' && getSellingInfo(variantsByProductId.get(String(product.id))).inStock).map(getShopCategoryName).filter(Boolean))], [products, variantsByProductId]);
  const currentFilters = parseShopQuery(searchParams, categories);
  /** Cập nhật bộ lọc. */
  const setFilter = (changes) => setSearchParams(buildShopQuery({ ...currentFilters, ...changes }));
  const search = currentFilters.search;
  const category = currentFilters.category;
  const sortBy = currentFilters.sortBy;
  /** Cập nhật tìm kiếm. */
  const setSearch = (value) => setFilter({ search: value });
  /** Cập nhật danh mục. */
  const setCategory = (value) => setFilter({ category: value });
  /** Cập nhật thứ tự by. */
  const setSortBy = (value) => setFilter({ sortBy: value });

  const visibleProducts = useMemo(() => getVisibleShopProducts(products, variantsByProductId, currentFilters), [products, variantsByProductId, currentFilters]);

  /** Thực hiện chức năng on header tìm kiếm. */
  function onHeaderSearch(query, selectedCategory) {
    setFilter({ search: query, category: selectedCategory });
    document
      .getElementById('shop-products')
      ?.scrollIntoView({ behavior: 'smooth' });
  }

  /** Tải more danh sách sản phẩm. */
  function loadMoreProducts() {
    setItemsPerPage((current) => current + 8);
  }

  return {
    products,
    categories,
    search,
    setSearch,
    category,
    setCategory,
    sortBy,
    setSortBy,
    filters: currentFilters,
    setFilter,
    sizes,
    layout,
    setLayout,
    itemsPerPage,
    loadMoreProducts,
    hasMoreProducts: visibleProducts.length > itemsPerPage,
    variantsByProductId,
    visibleProducts,
    loadError,
    loading, error, stale, slow, retry,
    onHeaderSearch,
  };
}
