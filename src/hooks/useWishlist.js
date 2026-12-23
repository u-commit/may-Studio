import { useCallback, useEffect, useState } from 'react';
import {
  getWishlistItems,
  WISHLIST_EVENT,
} from '@/utils/wishlistStore';

/** Quản lý trạng thái và thao tác danh sách yêu thích cho component. */
export default function useWishlist() {
  const [items, setItems] = useState(getWishlistItems);

  const refresh = useCallback(() => setItems(getWishlistItems()), []);

  useEffect(() => {
    window.addEventListener(WISHLIST_EVENT, refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener(WISHLIST_EVENT, refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);

  return { items, refresh };
}
