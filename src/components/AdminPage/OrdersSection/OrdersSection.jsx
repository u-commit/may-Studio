import { useContext } from 'react';
import { FiAlertCircle } from 'react-icons/fi';
import { ToastContainer } from 'react-toastify';
import Button from '@components/Button/Button';
import Modal from '../ProductVariants/Modal/Modal';
import { ToastContext } from '@/contexts/ToastContext';
import useAdminOrders from '../hooks/useAdminOrders';
import styles from './styles.module.scss';
import OrderDeliveryDetails from '@components/OrderDeliveryDetails/OrderDeliveryDetails';

const {
  errorToast: errorToastClass,
  orders: ordersClass,
  list: listClass,
  card: cardClass,
  badge: badgeClass,
  actions: actionsClass,
  detail: detailClass,
  customer: customerClass,
  items: itemsClass,
  ordersBackdrop: ordersBackdropClass,
  confirmation: confirmationClass,
  warning: warningClass,
} = styles;

const { pending, confirmed, assigned, shipping, done, cancelled } = styles;
const statusClasses = {
  pending,
  confirmed,
  assigned,
  shipping,
  done,
  cancelled,
};

const labels = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  assigned: 'Shipper đã nhận',
  shipping: 'Đang giao',
  done: 'Hoàn tất',
  cancelled: 'Đã hủy',
};
const nextStatus = {
  pending: 'confirmed',
};
const actionLabels = {
  pending: 'Xác nhận đơn',
};
const paymentLabels = {
  cod: 'Thanh toán khi nhận hàng (COD)',
  bank: 'Chuyển khoản ngân hàng',
  bank_transfer: 'Chuyển khoản ngân hàng',
  sepay: 'Chuyển khoản qua SePay',
};
const formatMoney = (value) => `${value.toLocaleString('vi-VN')} ₫`;
const formatDate = (value) => new Date(value).toLocaleString('vi-VN');

export default function OrdersSection() {
  const { toast } = useContext(ToastContext);
  const {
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
  } = useAdminOrders({
    onError: (message) =>
      toast(message, {
        containerId: 'admin-orders',
        className: errorToastClass,
        icon: <FiAlertCircle aria-hidden='true' />,
        hideProgressBar: true,
        closeButton: false,
      }),
  });

  return (
    <section className={ordersClass} aria-label='Quản lý đơn hàng'>
      <ToastContainer containerId='admin-orders' position='top-right' />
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
        <div className={listClass}>
          {visibleOrders.map((order) => (
            <article key={order.id} className={cardClass}>
              <div>
                <strong>{order.id}</strong>
                <p>
                  {order.customer.name} · {order.customer.phone}
                </p>
                <small>{formatDate(order.createdAt)}</small>
              </div>
              <span className={`${badgeClass} ${statusClasses[order.status]}`}>
                {labels[order.status] ?? order.status}
              </span>
              <strong>{formatMoney(order.total)}</strong>
              <div className={actionsClass}>
                <Button
                  variant='secondary'
                  size='compact'
                  type='button'
                  content='Chi tiết'
                  onClick={() => setSelectedId(order.id)}
                />
                {nextStatus[order.status] && (
                  <Button
                    variant='admin-primary'
                    size='compact'
                    type='button'
                    content={
                      order.status === 'pending' &&
                      order.paymentMethod === 'sepay' &&
                      order.paymentStatus !== 'paid'
                        ? 'Xác nhận đã nhận tiền'
                        : actionLabels[order.status]
                    }
                    onClick={() =>
                      setConfirmation({
                        id: order.id,
                        status: nextStatus[order.status],
                        ...(order.status === 'pending' &&
                        order.paymentMethod === 'sepay' &&
                        order.paymentStatus !== 'paid'
                          ? { paymentReceived: true }
                          : {}),
                      })
                    }
                  />
                )}
                {order.status === 'confirmed' && (
                  <small className={styles.notice}>Đang chờ shipper nhận</small>
                )}
                {['pending', 'confirmed', 'assigned', 'shipping'].includes(
                  order.status
                ) && (
                  <Button
                    variant='danger'
                    size='compact'
                    type='button'
                    content='Hủy đơn'
                    onClick={() =>
                      setConfirmation({ id: order.id, status: 'cancelled' })
                    }
                  />
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      {selected && (
        <Modal
          titleId='order-detail-title'
          onClose={() => setSelectedId(null)}
          contentClassName={styles.detailModal}
        >
          <section
            className={detailClass}
            aria-label={`Chi tiết ${selected.id}`}
          >
            <Button
              variant='secondary'
              size='compact'
              type='button'
              content='Đóng chi tiết'
              onClick={() => setSelectedId(null)}
            />
            <h3 id='order-detail-title'>Chi tiết {selected.id}</h3>
            <span className={`${badgeClass} ${statusClasses[selected.status]}`}>
              {labels[selected.status] ?? selected.status}
            </span>
            <dl className={customerClass}>
              <dt>Mã đơn</dt>
              <dd>{selected.id}</dd>
              <dt>Ngày tạo</dt>
              <dd>{formatDate(selected.createdAt)}</dd>
              <dt>Người nhận</dt>
              <dd>{selected.customer.name}</dd>
              <dt>Số điện thoại</dt>
              <dd>{selected.customer.phone}</dd>
              <dt>Địa chỉ</dt>
              <dd>{selected.customer.address}</dd>
              <dt>Ghi chú</dt>
              <dd>{selected.customer.note || 'Không có'}</dd>
              <dt>Phương thức thanh toán</dt>
              <dd>
                {paymentLabels[selected.paymentMethod] ??
                  selected.paymentMethod ??
                  'Chưa có thông tin'}
              </dd>
              {selected.paymentMethod === 'sepay' && (
                <>
                  <dt>Thanh toán</dt>
                  <dd>
                    {selected.paymentStatus === 'paid'
                      ? 'Đã nhận tiền (admin xác nhận)'
                      : 'Chờ xác nhận nhận tiền'}
                  </dd>
                  {selected.paymentConfirmedAt && (
                    <>
                      <dt>Thời gian xác nhận</dt>
                      <dd>{formatDate(selected.paymentConfirmedAt)}</dd>
                    </>
                  )}
                </>
              )}
            </dl>
            <h4>Sản phẩm</h4>
            <ul className={itemsClass}>
              {selected.items.map((item) => (
                <li key={item.variantId}>
                  <strong>{item.name}</strong>
                  <p>
                    Màu: {item.color || 'Không có'} · Size:{' '}
                    {item.size || 'Không có'}
                  </p>
                  <p>
                    Số lượng: {item.quantity} · Đơn giá:{' '}
                    {formatMoney(item.price)}
                  </p>
                </li>
              ))}
            </ul>
            <p>
              <strong>Tổng tiền: {formatMoney(selected.total)}</strong>
            </p>
            <OrderDeliveryDetails key={selected.id} order={selected} />
          </section>
        </Modal>
      )}
      {confirmation && (
        <Modal
          alert
          titleId='order-confirm-title'
          onClose={() => setConfirmation(null)}
          className={ordersBackdropClass}
          contentClassName={confirmationClass}
        >
          <h2 id='order-confirm-title'>
            {confirmingPayment
              ? 'Xác nhận đã nhận tiền'
              : cancelling
                ? 'Hủy đơn hàng'
                : confirmation.status === 'confirmed'
                  ? 'Xác nhận đơn hàng'
                  : 'Cập nhật trạng thái đơn hàng'}
          </h2>
          <p>
            {cancelling
              ? `Bạn có chắc muốn hủy đơn ${confirmation.id}?`
              : `Chuyển đơn ${confirmation.id} sang trạng thái “${labels[confirmation.status]}”?`}
          </p>
          {confirmationOrder && (
            <p>Người nhận: {confirmationOrder.customer.name}</p>
          )}
          {confirmingPayment && confirmationOrder && (
            <p className={warningClass}>
              <FiAlertCircle aria-hidden='true' />
              Chỉ xác nhận sau khi kiểm tra ngân hàng đã nhận đủ{' '}
              {formatMoney(confirmationOrder.total)} với nội dung{' '}
              {confirmationOrder.id}. Trang khách sẽ hiển thị “Thanh toán thành
              công”.
            </p>
          )}
          {cancelling && (
            <p className={warningClass}>
              <FiAlertCircle aria-hidden='true' />
              Tồn kho của các sản phẩm trong đơn sẽ được hoàn lại khi hủy.
              {confirmationOrder?.paymentStatus === 'paid' &&
                ' Đơn đã nhận tiền; thao tác này không tự hoàn tiền cho khách.'}
            </p>
          )}
          <footer className={actionsClass}>
            <Button
              variant='secondary'
              size='compact'
              type='button'
              content='Quay lại'
              onClick={() => setConfirmation(null)}
            />
            <Button
              variant={cancelling ? 'danger' : 'admin-primary'}
              size='compact'
              type='button'
              content={
                confirmingPayment
                  ? 'Đã kiểm tra và nhận đủ tiền'
                  : cancelling
                    ? 'Xác nhận hủy đơn'
                    : 'Xác nhận'
              }
              onClick={confirmAction}
            />
          </footer>
        </Modal>
      )}
    </section>
  );
}
