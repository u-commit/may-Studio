import { useState } from 'react';
import useOrders from '@/hooks/useOrders';
import {
  acceptOrderByShipper,
  startDelivery,
  completeDelivery,
  getShipperOrders,
} from '@/utils/orderStore';

/** Quản lý trạng thái và thao tác shipper danh sách đơn hàng cho component. */
export default function useShipperOrders(shipper, onError) {
  const { orders, refreshOrders } = useOrders();
  const [tab, setTab] = useState('available');
  const [captureId, setCaptureId] = useState(null);
  const [sent, setSent] = useState(false);
  const available = orders.filter(
    (order) => order.status === 'confirmed' && !order.shipper
  );
  const mine = orders.filter(
    (order) =>
      order.shipper?.id === shipper.id &&
      ['assigned', 'shipping'].includes(order.status)
  );
  const captureOrder = getShipperOrders(shipper.id).find(
    (order) => order.id === captureId && order.status === 'shipping'
  );
  /** Thực hiện thao tác. */
  function act(action, ...args) {
    const result = action(...args);
    refreshOrders();
    if (!result.ok) onError(result.error);
    return result;
  }
  return {
    tab,
    setTab,
    available,
    mine,
    captureOrder,
    setCaptureId,
    sent,
    accept: (id) => {
      if (act(acceptOrderByShipper, id, shipper).ok) {
        setTab('mine');
        setSent(false);
      }
    },
    start: (id) => act(startDelivery, id, shipper.id),
    complete: (proof) => {
      if (act(completeDelivery, captureId, shipper.id, proof).ok) {
        setCaptureId(null);
        setSent(true);
      }
    },
  };
}
