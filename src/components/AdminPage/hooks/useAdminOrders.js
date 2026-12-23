import { useMemo, useState } from 'react';
import useOrders from '@/hooks/useOrders';
import { cancelOrder, updateOrderStatus } from '@/utils/orderStore';

/** Quản lý trạng thái và thao tác quản trị viên danh sách đơn hàng cho component. */
export default function useAdminOrders({ onError }) {
  const { orders, refreshOrders } = useOrders();
  const [filter, setFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const selected = orders.find((order) => order.id === selectedId);
  const confirmationOrder = orders.find(
    (order) => order.id === confirmation?.id
  );
  const cancelling = confirmation?.status === 'cancelled';
  const confirmingPayment = Boolean(confirmation?.paymentReceived);

  const visibleOrders = useMemo(
    () =>
      filter === 'all'
        ? orders
        : orders.filter((order) => order.status === filter),
    [orders, filter]
  );

  /** Thực hiện xử lý confirm action. */
  const confirmAction = () => {
    if (!confirmation) return;

    const result = cancelling
      ? cancelOrder(confirmation.id)
      : updateOrderStatus(confirmation.id, confirmation.status, {
          paymentReceived: confirmingPayment,
        });
    refreshOrders();
    if (!result.ok) {
      onError(result.error);
      return;
    }
    setSelectedId(result.order.id);
    setConfirmation(null);
  };

  return {
    filter,
    setFilter,
    selected,
    setSelectedId,
    confirmation,
    setConfirmation,
    confirmationOrder,
    cancelling,
    confirmingPayment,
    visibleOrders,
    confirmAction,
  };
}
