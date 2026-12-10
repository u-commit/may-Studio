import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { FiTruck, FiCheckCircle } from 'react-icons/fi';
import { ToastContainer } from 'react-toastify';
import { ToastContext } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/useAuth';
import useShipperOrders from './hooks/useShipperOrders';
import ShipperOrderCard from './ShipperOrderCard/ShipperOrderCard';
import DeliveryProofCapture from './DeliveryProofCapture/DeliveryProofCapture';
import styles from './styles.module.scss';

export default function ShipperPage() {
  const { user, signOut } = useAuth();
  const { toast } = useContext(ToastContext);
  const onError = (message) =>
    toast(message, { containerId: 'shipper', type: 'error' });
  const model = useShipperOrders(user, onError);
  const visible = model.tab === 'available' ? model.available : model.mine;
  return (
    <main className={styles.page}>
      <ToastContainer containerId='shipper' />
      <header className={styles.header}>
        <Link to='/'>MÂY STUDIO</Link>
        <button type='button' onClick={signOut}>
          Đăng xuất
        </button>
      </header>
      <section className={styles.intro}>
        <FiTruck aria-hidden='true' />
        <div>
          <h1>Giao hàng</h1>
          <p>
            {user.name} · {user.id}
          </p>
        </div>
      </section>
      <div
        className={styles.tabs}
        role='tablist'
        aria-label='Danh sách giao hàng'
      >
        {[
          ['available', 'Đơn chờ nhận', model.available.length],
          ['mine', 'Đơn của tôi', model.mine.length],
        ].map(([id, label, count]) => (
          <button
            key={id}
            id={`tab-${id}`}
            role='tab'
            aria-selected={model.tab === id}
            tabIndex={model.tab === id ? 0 : -1}
            aria-controls='shipper-orders'
            type='button'
            onClick={() => model.setTab(id)}
            onKeyDown={(event) => {
              if (
                !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)
              )
                return;
              event.preventDefault();
              const next =
                event.key === 'Home'
                  ? 'available'
                  : event.key === 'End'
                    ? 'mine'
                    : model.tab === 'available'
                      ? 'mine'
                      : 'available';
              model.setTab(next);
              document.getElementById(`tab-${next}`)?.focus();
            }}
          >
            {label} <span>{count}</span>
          </button>
        ))}
      </div>
      {model.sent && (
        <p className={styles.success} role='status'>
          <FiCheckCircle aria-hidden='true' />
          Đã gửi ảnh lên hệ thống
        </p>
      )}
      <section
        id='shipper-orders'
        role='tabpanel'
        aria-labelledby={`tab-${model.tab}`}
        className={styles.list}
      >
        {!visible.length && (
          <div className={styles.empty}>
            <FiTruck aria-hidden='true' />
            <h2>
              {model.tab === 'available'
                ? 'Chưa có đơn chờ nhận'
                : 'Bạn chưa có đơn đang giao'}
            </h2>
            <p>Đơn hàng mới sẽ tự cập nhật tại đây.</p>
          </div>
        )}
        {visible.map((order) => (
          <ShipperOrderCard
            key={order.id}
            order={order}
            onAccept={model.accept}
            onStart={model.start}
            onCapture={model.setCaptureId}
          />
        ))}
      </section>
      {model.captureOrder && (
        <DeliveryProofCapture
          key={model.captureOrder.id}
          order={model.captureOrder}
          onClose={() => model.setCaptureId(null)}
          onComplete={model.complete}
          onError={onError}
        />
      )}
    </main>
  );
}
