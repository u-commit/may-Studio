import useOrders from '@/hooks/useOrders';

/** Quản lý trạng thái và thao tác khách hàng danh sách đơn hàng cho component. */
export default function useCustomerOrders({ user }) {
  const { orders } = useOrders();
  const userId = String(user?.id ?? user?._id ?? '');
  // TODO(server): thay nguồn đọc tại orderStore khi có API; dữ liệu hiện chỉ chia sẻ trong cùng một trình duyệt.
  return {
    orders: userId
      ? orders.filter(
          (order) => String(order.customer?.userId ?? '') === userId
        )
      : [],
    loading: false,
    error: '',
  };
}
