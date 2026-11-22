import { useEffect, useMemo, useState } from 'react';
import {
  cancelOrder,
  getOrders,
  ORDER_EVENT,
  updateOrderStatus,
} from '../../../utils/orderStore.js';
import styles from './styles.module.scss';

const labels = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao',
  done: 'Hoàn tất',
  cancelled: 'Đã hủy',
};
const nextStatus = {
  pending: 'confirmed',
  confirmed: 'shipping',
  shipping: 'done',
};

export default function OrdersSection() {
  const [orders, setOrders] = useState(getOrders);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  useEffect(() => {
    const refresh = (event) =>
      setOrders(Array.isArray(event.detail) ? event.detail : getOrders());
    window.addEventListener(ORDER_EVENT, refresh);
    return () => window.removeEventListener(ORDER_EVENT, refresh);
  }, []);
  const visibleOrders = useMemo(
    () =>
      filter === 'all'
        ? orders
        : orders.filter((order) => order.status === filter),
    [orders, filter]
  );
  const run = (action) => {
    const result = action();
    if (!result.ok) window.alert(result.error);
    else {
      setOrders(getOrders());
      setSelected(result.order);
    }
  };
  return (
    <section className={styles.orders}>
      <header>
        <h2>Đơn hàng</h2>
        <label>
          Lọc trạng thái{' '}
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value='all'>Tất cả</option>
            {Object.entries(labels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </header>
      {!visibleOrders.length ? (
        <p>Chưa có đơn hàng.</p>
      ) : (
        <div className={styles.list}>
          {visibleOrders.map((order) => (
            <article key={order.id} className={styles.card}>
              <div>
                <strong>{order.id}</strong>
                <p>
                  {order.customer.name} · {order.customer.phone}
                </p>
                <small>
                  {new Date(order.createdAt).toLocaleString('vi-VN')}
                </small>
              </div>
              <span>{labels[order.status] ?? order.status}</span>
              <strong>{order.total.toLocaleString('vi-VN')} ₫</strong>
              <div className={styles.actions}>
                <button type='button' onClick={() => setSelected(order)}>
                  Chi tiết
                </button>
                {nextStatus[order.status] && (
                  <button
                    type='button'
                    onClick={() =>
                      run(() =>
                        updateOrderStatus(order.id, nextStatus[order.status])
                      )
                    }
                  >
                    Chuyển: {labels[nextStatus[order.status]]}
                  </button>
                )}
                {['pending', 'confirmed', 'shipping'].includes(
                  order.status
                ) && (
                  <button
                    type='button'
                    onClick={() => run(() => cancelOrder(order.id))}
                  >
                    Hủy đơn
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      {selected && (
        <div className={styles.detail}>
          <button type='button' onClick={() => setSelected(null)}>
            Đóng
          </button>
          <h3>Chi tiết {selected.id}</h3>
          <p>
            {selected.customer.name} · {selected.customer.phone} ·{' '}
            {selected.customer.address}
          </p>
          {selected.customer.note && <p>Ghi chú: {selected.customer.note}</p>}
          {selected.items.map((item) => (
            <p key={item.variantId}>
              {item.name} · {item.color} · {item.size} · {item.quantity} ×{' '}
              {item.price.toLocaleString('vi-VN')} ₫
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
