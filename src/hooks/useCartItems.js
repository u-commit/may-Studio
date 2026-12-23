import { useEffect, useMemo, useState } from 'react';
import { CART_EVENT, CART_STORAGE_KEY, getCartItems } from '@/utils/cartStore';

/** Quản lý trạng thái và thao tác giỏ hàng items cho component. */
export default function useCartItems() {
  const [items, setItems] = useState(getCartItems);

  useEffect(() => {
    /** Tải lại. */
    const refresh = (event) =>
      setItems(Array.isArray(event.detail) ? event.detail : getCartItems());
    /** Xử lý storage. */
    const handleStorage = (event) => {
      if (event.key === CART_STORAGE_KEY || event.key === null) {
        setItems(getCartItems());
      }
    };
    window.addEventListener(CART_EVENT, refresh);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(CART_EVENT, refresh);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const totals = useMemo(
    () =>
      items.reduce(
        (result, item) => {
          const quantity = Number(item.quantity) || 0;
          result.count += quantity;
          result.total +=
            (Number(item.price ?? item.salePrice) || 0) * quantity;
          return result;
        },
        { count: 0, total: 0 }
      ),
    [items]
  );

  return { items, ...totals };
}
