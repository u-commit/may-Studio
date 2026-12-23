import { useCallback, useEffect, useState } from 'react';
import { getOrders, ORDER_EVENT, ORDER_STORAGE_KEY } from '@/utils/orderStore';

/** Quản lý trạng thái và thao tác danh sách đơn hàng cho component. */
export default function useOrders() {
  const [orders, setOrders] = useState(getOrders);
  const refreshOrders = useCallback(() => setOrders(getOrders()), []);

  useEffect(() => {
    /** Xử lý storage. */
    const handleStorage = (event) => {
      if (event.key === ORDER_STORAGE_KEY || event.key === null)
        refreshOrders();
    };
    window.addEventListener(ORDER_EVENT, refreshOrders);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(ORDER_EVENT, refreshOrders);
      window.removeEventListener('storage', handleStorage);
    };
  }, [refreshOrders]);

  return { orders, refreshOrders };
}
