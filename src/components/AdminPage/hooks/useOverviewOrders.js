import useOrders from '@/hooks/useOrders';

/** Quản lý trạng thái và thao tác overview danh sách đơn hàng cho component. */
export default function useOverviewOrders() {
  const { orders } = useOrders();
  const completed = orders.filter((order) => order.status === 'done');
  return {
    orders,
    revenue: completed.reduce(
      (sum, order) => sum + Number(order.total || 0),
      0
    ),
    recent: [...orders]
      .sort(
        (a, b) =>
          (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)
      )
      .slice(0, 5),
  };
}
