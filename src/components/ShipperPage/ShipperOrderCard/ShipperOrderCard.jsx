import { FiMapPin, FiPhone, FiPackage } from 'react-icons/fi';
import styles from './styles.module.scss';

export default function ShipperOrderCard({
  order,
  onAccept,
  onStart,
  onCapture,
}) {
  const paid =
    order.paymentMethod === 'sepay' && order.paymentStatus === 'paid';
  return (
    <article className={styles.card}>
      <header>
        <strong>{order.id}</strong>
        <span>
          {
            {
              confirmed: 'Chờ nhận',
              assigned: 'Shipper đã nhận đơn',
              shipping: 'Đang giao',
            }[order.status]
          }
        </span>
      </header>
      <h2>{order.customer.name}</h2>
      <p>
        <FiMapPin aria-hidden='true' />
        {order.customer.address}
      </p>
      <a href={`tel:${order.customer.phone}`}>
        <FiPhone aria-hidden='true' />
        {order.customer.phone}
      </a>
      {order.customer.note && <p>Ghi chú: {order.customer.note}</p>}
      <div className={styles.amount}>
        <span>{paid ? 'Đã thanh toán · Thu hộ' : 'Tiền thu hộ (COD)'}</span>
        <strong>
          {(order.paymentMethod === 'cod'
            ? Number(order.total)
            : 0
          ).toLocaleString('vi-VN')}{' '}
          ₫
        </strong>
      </div>
      {order.paymentMethod === 'sepay' && !paid && (
        <p>Chờ xác nhận thanh toán SePay. Không thu hộ.</p>
      )}
      <button
        type='button'
        onClick={() =>
          order.status === 'confirmed'
            ? onAccept(order.id)
            : order.status === 'assigned'
              ? onStart(order.id)
              : onCapture(order.id)
        }
      >
        <FiPackage aria-hidden='true' />
        {
          {
            confirmed: 'Nhận đơn',
            assigned: 'Bắt đầu giao',
            shipping: 'Chụp ảnh giao hàng',
          }[order.status]
        }
      </button>
    </article>
  );
}
