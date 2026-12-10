import { useState } from 'react';
import { FiMaximize2, FiCheck } from 'react-icons/fi';
import Modal from '@components/AdminPage/ProductVariants/Modal/Modal';
import styles from './styles.module.scss';

const steps = [
  ['pending', 'Đã đặt'],
  ['confirmed', 'Đã xác nhận'],
  ['assigned', 'Shipper đã nhận'],
  ['shipping', 'Đang giao'],
  ['done', 'Đã giao'],
];
const date = (value) => (value ? new Date(value).toLocaleString('vi-VN') : '');
const actor = (value) =>
  ({ admin: 'Quản trị viên', customer: 'Khách hàng' })[value] || value;
export default function OrderDeliveryDetails({ order, showTimeline = true }) {
  const [zoom, setZoom] = useState(false);
  const proof = order.deliveryProof;
  const events = Array.isArray(order.timeline) ? order.timeline : [];
  const current = steps.findIndex(([status]) => status === order.status);
  return (
    <div className={styles.details}>
      {showTimeline && (
        <section aria-label='Dòng thời gian đơn hàng'>
          <h4>Tiến trình đơn hàng</h4>
          <ol className={styles.timeline}>
            {steps.map(([status, label], index) => {
              const event = events.find((entry) => entry.status === status);
              const reached = !!event || current >= index;
              return (
                <li
                  key={status}
                  className={reached ? styles.reached : styles.future}
                  aria-current={status === order.status ? 'step' : undefined}
                >
                  <span className={styles.dot}>
                    {reached && <FiCheck aria-hidden='true' />}
                  </span>
                  <div>
                    <strong>{label}</strong>
                    {(event?.at ||
                      (status === 'pending' && order.createdAt)) && (
                      <small>{date(event?.at || order.createdAt)}</small>
                    )}
                    {event?.by && (
                      <small>Người cập nhật: {actor(event.by)}</small>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          {order.status === 'cancelled' && (
            <p>
              Đơn đã hủy
              {events.find((entry) => entry.status === 'cancelled')?.at
                ? ` · ${date(events.find((entry) => entry.status === 'cancelled').at)}`
                : ''}
            </p>
          )}
        </section>
      )}
      <section>
        <h4>Shipper phụ trách</h4>
        {order.shipper ? (
          <p>
            {order.shipper.name} · {order.shipper.code || order.shipper.id}
          </p>
        ) : (
          <p>Đang chờ shipper nhận</p>
        )}
      </section>
      <section>
        <h4>Ảnh xác nhận giao hàng</h4>
        {proof?.image ? (
          <>
            <button
              type='button'
              className={styles.photo}
              aria-label='Phóng to ảnh xác nhận giao hàng'
              onClick={() => setZoom(true)}
            >
              <img
                src={proof.image}
                alt={`Ảnh xác nhận giao hàng đơn ${order.id}`}
              />
              <span>
                <FiMaximize2 aria-hidden='true' /> Phóng to ảnh
              </span>
            </button>
            <p>Thời gian chụp: {date(proof.takenAt)}</p>
            <p>
              {proof.location
                ? `Vị trí: ${proof.location.lat}, ${proof.location.lng} · Độ chính xác: ${Math.round(proof.location.accuracy)} m`
                : 'Không có vị trí'}
            </p>
            <p>
              Người gửi: {order.shipper?.name || proof.uploadedBy} ·{' '}
              {proof.uploadedBy}
            </p>
          </>
        ) : (
          <p>Chưa có ảnh, hiển thị khi shipper gửi lên</p>
        )}
      </section>
      {zoom && (
        <Modal
          titleId='delivery-photo-title'
          onClose={() => setZoom(false)}
          contentClassName={styles.zoom}
        >
          <h2 id='delivery-photo-title'>Ảnh giao hàng · {order.id}</h2>
          <img
            src={proof.image}
            alt={`Ảnh xác nhận giao hàng đơn ${order.id} phóng to`}
          />
          <button type='button' onClick={() => setZoom(false)}>
            Đóng ảnh
          </button>
        </Modal>
      )}
    </div>
  );
}
