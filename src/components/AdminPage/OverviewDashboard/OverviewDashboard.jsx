import FinancePanel from './FinancePanel';
import useOverviewOrders from '../hooks/useOverviewOrders';
import styles from './styles.module.scss';
import badges from '../OrdersSection/styles.module.scss';
const money = (value) => `${Number(value).toLocaleString('vi-VN')} ₫`;
const labels = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  assigned: 'Shipper đã nhận',
  shipping: 'Đang giao',
  done: 'Hoàn tất',
  cancelled: 'Đã hủy',
};
function OverviewDashboard({
  products,
  customers,
  variantSummaries = new Map(),
  onAddProduct,
  onViewOrders,
}) {
  const { orders, revenue, recent } = useOverviewOrders();
  const productCount = products.length;
  const activeCustomers = customers.filter(
    (customer) => customer.active
  ).length;
  const { metricGrid, metricCard } = styles;
  return (
    <div className={styles.dashboard}>
      <div className={metricGrid}>
        <button type='button' className={metricCard} onClick={onAddProduct}>
          <span>Sản phẩm</span>
          <strong>{productCount}</strong>
          <small>Thêm sản phẩm</small>
        </button>

        <div className={metricCard}>
          <span>Khách hàng hoạt động</span>
          <strong>{activeCustomers}</strong>
          <small>Đang có thể đặt hàng</small>
        </div>

        <div className={metricCard}>
          <span>Hàng sắp hết</span>
          <strong>
            {
              products.filter(
                (product) =>
                  (variantSummaries.get(String(product.id))?.stock ?? 0) > 0 &&
                  (variantSummaries.get(String(product.id))?.stock ?? 0) < 5
              ).length
            }
          </strong>
          <small>Cần bổ sung tồn kho</small>
        </div>

        <div className={metricCard}>
          <span>Tổng doanh thu</span>
          <strong>{money(revenue)}</strong>
          <small>{orders.length} đơn hàng</small>
        </div>
      </div>
      <div className={styles.panels}>
        <FinancePanel orders={orders} />
        <section className={styles.panel} aria-label='Đơn gần đây'>
          <header>
            <h2>Đơn gần đây</h2>
            <button type='button' onClick={onViewOrders}>
              Xem tất cả đơn hàng
            </button>
          </header>
          {!recent.length ? (
            <p className={styles.empty}>
              Chưa có đơn hàng. Các đơn mới sẽ xuất hiện tại đây.
            </p>
          ) : (
            <ul className={styles.recent}>
              {recent.map((order) => (
                <li key={order.id}>
                  <button
                    type='button'
                    onClick={onViewOrders}
                    aria-label={`Xem đơn ${order.id}`}
                  >
                    <span>
                      <strong>{order.id}</strong>
                      <small>{order.customer?.name}</small>
                    </span>
                    <b>{money(order.total)}</b>
                    <span className={`${badges.badge} ${badges[order.status]}`}>
                      {labels[order.status] || order.status}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
export default OverviewDashboard;
