import Modal from '../Modal/Modal';
import './styles.module.scss';

export default function AddressDeleteModal({ address, model, onClose }) {
  return (
    <Modal title='Xóa địa chỉ?' busy={model.action.busy} onClose={onClose}>
      <p>
        {address.recipientName} · {address.streetAddress}
      </p>
      {model.action.error && <p role='alert'>{model.action.error}</p>}
      <div className='address-delete'>
        <button disabled={model.action.busy} onClick={onClose}>
          Hủy
        </button>
        <button
          className='customer-danger'
          disabled={model.action.busy}
          onClick={async () => {
            if (await model.remove(address.id)) onClose();
          }}
        >
          Xác nhận xóa
        </button>
      </div>
    </Modal>
  );
}
