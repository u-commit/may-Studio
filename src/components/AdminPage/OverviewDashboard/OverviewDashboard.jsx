import { useEffect, useState } from 'react';
import { getOrders, ORDER_EVENT } from '../../../utils/orderStore.js';
import styles from './styles.module.scss';
function OverviewDashboard({ products, customers, variantSummaries = new Map(), onAddProduct }) {
  const [orders, setOrders] = useState(getOrders);
  useEffect(() => {
    const refresh = (event) => setOrders(Array.isArray(event.detail) ? event.detail : getOrders());
    window.addEventListener(ORDER_EVENT, refresh);
    return () => window.removeEventListener(ORDER_EVENT, refresh);
  }, []);
  const productCount = products.length;
  const activeCustomers = customers.filter(
    (customer) => customer.active
  ).length;
  const { metricGrid, metricCard } = styles;
  return (
    <div>
      <div className={metricGrid}>
        <button type='button' className={metricCard} onClick={onAddProduct}>
          <span>Sản phẩm</span>
          <strong>{productCount}</strong>
          <small>Thêm mới hoặc cập nhật</small>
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
                  (variantSummaries.get(String(product.id))?.stock ?? 0) > 0 && (variantSummaries.get(String(product.id))?.stock ?? 0) < 5
              ).length
            }
          </strong>
          <small>Cần bổ sung tồn kho</small>
        </div>

        <div className={metricCard}>
          <span>Tổng doanh thu</span>
          <strong>
            {orders.filter((order) => order.status === 'done')
              .reduce((sum, order) => sum + Number(order.total || 0), 0)
              .toLocaleString('vi-VN')}{' '}
            ₫
          </strong>
          <small>{orders.length} đơn hàng</small>
        </div>
      </div>
    </div>
  );
}
export default OverviewDashboard;
