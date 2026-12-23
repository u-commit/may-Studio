import { useEffect, useState } from 'react';
import useCartItems from './useCartItems';
import useProducts from './useProducts';
import useStorefrontVariants from '@components/ProductItem/useStorefrontVariants';
import { getProductVariants } from '@/apis/productVariantsService';
import { syncCart } from '@/utils/cartStore';

/** Quản lý trạng thái và thao tác giỏ hàng cho component. */
export default function useCart() {
  const cart = useCartItems();
  const { products, loading, error, stale } = useProducts();
  const variantsByProductId = useStorefrontVariants(products);
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    if (loading || error || stale) return;
    // Read the complete inventory instead of the hook's temporary empty state.
    //  dữ liệu giỏ hàng và tồn kho chỉ chia sẻ trong cùng một trình duyệt.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMessages(syncCart(getProductVariants(products)));
  }, [products, loading, error, stale, variantsByProductId]);

  return { ...cart, products, messages };
}
