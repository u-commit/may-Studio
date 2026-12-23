import { useMemo, useState } from 'react';
/** Quản lý trạng thái và thao tác sản phẩm danh sách cho component. */
export default function useProductList({ products }) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const visibleProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('vi');
    return products.filter((product) => {
      const text =
        `${product.name} ${product.id} ${product.manufacturer} ${product.description ?? ''}`.toLocaleLowerCase(
          'vi'
        );
      return (
        (!query || text.includes(query)) &&
        (category === 'all' || product.category === category)
      );
    });
  }, [products, search, category]);
  return {
    search,
    setSearch,
    category,
    setCategory,
    visibleProducts,
  };
}
