import useProducts from '@/hooks/useProducts';
import { getShopProductId } from '@components/ShopPage/hooks/shopHelpers';

/** Quản lý trạng thái và thao tác sản phẩm detail cho component. */
export default function useProductDetail(productId) {
  const { products, loading, error, stale, slow, retry } = useProducts();

  const product = products.find(
    (item) => getShopProductId(item) === String(productId) && item.status !== 'draft'
  );

  return { product, products, loading, error, stale, slow, retry };
}
