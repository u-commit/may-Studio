import useOrders from '@/hooks/useOrders';

export default function useOverviewOrders() {
  const { orders } = useOrders();
  const completed = orders.filter((order) => order.status === 'done');
  const totals = new Map();
  for (const order of completed) {
    const value =
      order.deliveryProof?.takenAt ||
      order.timeline?.find((entry) => entry.status === 'done')?.at ||
      order.createdAt;
    const parsed = new Date(value);
    if (!Number.isFinite(parsed.getTime())) continue;
    const day = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
    totals.set(day, (totals.get(day) || 0) + Number(order.total || 0));
  }
  const dailyRevenue = [...totals].sort(([a], [b]) => a.localeCompare(b));
  return {
    orders,
    revenue: completed.reduce(
      (sum, order) => sum + Number(order.total || 0),
      0
    ),
    waiting: orders.filter(
      (order) => order.status === 'confirmed' && !order.shipper
    ).length,
    shipping: orders.filter((order) => order.status === 'shipping').length,
    recent: [...orders]
      .sort(
        (a, b) =>
          (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)
      )
      .slice(0, 5),
    dailyRevenue,
  };
}
