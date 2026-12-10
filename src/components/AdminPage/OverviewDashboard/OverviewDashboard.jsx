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
  const { orders, revenue, waiting, shipping, recent, dailyRevenue } =
    useOverviewOrders();
  const chartDays = dailyRevenue.slice(-7);
  const maximum = Math.max(1, ...chartDays.map(([, total]) => total));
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
      <div className={styles.dispatchGrid}>
        <button type='button' className={metricCard} onClick={onViewOrders}>
          <span>Đơn chờ shipper nhận</span>
          <strong>{waiting}</strong>
          <small>Đã xác nhận, chưa có shipper</small>
        </button>
        <button type='button' className={metricCard} onClick={onViewOrders}>
          <span>Đang giao</span>
          <strong>{shipping}</strong>
          <small>Shipper đã bắt đầu giao</small>
        </button>
      </div>
      <div className={styles.panels}>
        <section className={styles.panel} aria-label='Doanh thu theo ngày'>
          <h2>Doanh thu theo ngày</h2>
          {!chartDays.length ? (
            <p className={styles.empty}>
              Chưa có đơn hoàn tất để hiển thị doanh thu.
            </p>
          ) : (
            <>
              <p>7 ngày có doanh thu gần nhất · Chỉ tính đơn hoàn tất</p>
              <svg
                className={styles.chart}
                viewBox='0 0 520 250'
                role='img'
                aria-labelledby='revenue-chart-title'
              >
                <title id='revenue-chart-title'>
                  Doanh thu theo ngày, đơn vị đồng. Chi tiết trong bảng bên
                  dưới.
                </title>
                {[0, 0.5, 1].map((ratio) => (
                  <g key={ratio}>
                    <line
                      className={styles.grid}
                      x1='72'
                      y1={210 - ratio * 170}
                      x2='510'
                      y2={210 - ratio * 170}
                    />
                    <text x='64' y={214 - ratio * 170} textAnchor='end'>
                      {Math.round((maximum * ratio) / 1000).toLocaleString(
                        'vi-VN'
                      )}
                      k
                    </text>
                  </g>
                ))}
                {chartDays.map(([day, total], index) => {
                  const slot = 438 / chartDays.length;
                  const height = (total / maximum) * 170;
                  return (
                    <g key={day}>
                      <rect
                        className={styles.bar}
                        x={72 + index * slot + slot * 0.2}
                        y={210 - height}
                        width={slot * 0.6}
                        height={height}
                        rx='4'
                      >
                        <title>
                          {day}: {money(total)}
                        </title>
                      </rect>
                      <text
                        x={72 + index * slot + slot / 2}
                        y='234'
                        textAnchor='middle'
                      >
                        {day.slice(8)}/{day.slice(5, 7)}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <details className={styles.revenueTable}>
                <summary>Xem bảng doanh thu</summary>
                <table>
                  <thead>
                    <tr>
                      <th scope='col'>Ngày</th>
                      <th scope='col'>Doanh thu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dailyRevenue.map(([day, total]) => (
                      <tr key={day}>
                        <td>{day.split('-').reverse().join('/')}</td>
                        <td>{money(total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </>
          )}
        </section>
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
