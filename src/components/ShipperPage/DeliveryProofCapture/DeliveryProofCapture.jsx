import { useRef } from 'react';
import { FiCamera } from 'react-icons/fi';
import Modal from '@components/AdminPage/ProductVariants/Modal/Modal';
import useDeliveryProof from '../hooks/useDeliveryProof';
import styles from './styles.module.scss';

export default function DeliveryProofCapture({
  order,
  onClose,
  onComplete,
  onError,
}) {
  const input = useRef(null);
  const { proof, busy, error, choose } = useDeliveryProof(onError);
  return (
    <Modal
      titleId='proof-title'
      onClose={onClose}
      contentClassName={styles.capture}
    >
      <h2 id='proof-title'>Ảnh xác nhận giao hàng</h2>
      <p>
        Đơn {order.id} · {order.customer.name}
      </p>
      <div className={styles.frame}>
        {proof ? (
          <img src={proof.image} alt={`Ảnh giao hàng đơn ${order.id}`} />
        ) : (
          <FiCamera aria-hidden='true' />
        )}
      </div>
      <input
        ref={input}
        type='file'
        tabIndex={-1}
        accept='image/*'
        capture='environment'
        aria-label='Ảnh xác nhận giao hàng'
        className={styles.file}
        onChange={(event) => {
          choose(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <button
        type='button'
        disabled={busy}
        onClick={() => input.current.click()}
      >
        <FiCamera aria-hidden='true' /> {proof ? 'Chụp lại' : 'Chụp ảnh'}
      </button>
      <p role='status'>
        {busy
          ? 'Đang xử lý ảnh và lấy vị trí…'
          : proof
            ? proof.location
              ? 'Đã ghi nhận vị trí'
              : 'Không có vị trí'
            : 'Cần chụp ảnh trước khi xác nhận giao hàng.'}
      </p>
      {error && <p role='alert'>{error}</p>}
      <footer>
        <button type='button' onClick={onClose}>
          Quay lại
        </button>
        <button
          type='button'
          className={styles.primary}
          disabled={!proof || busy}
          onClick={() => onComplete(proof)}
        >
          Xác nhận đã giao
        </button>
      </footer>
    </Modal>
  );
}
