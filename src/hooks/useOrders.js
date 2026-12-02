import { useCallback, useEffect, useState } from 'react';
import { getOrders, ORDER_EVENT, ORDER_STORAGE_KEY } from '@/utils/orderStore';

export default function useOrders() {
  const [orders, setOrders] = useState(getOrders);
  const refreshOrders = useCallback(() => setOrders(getOrders()), []);

  useEffect(() => {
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
