import { useState } from 'react';
import AddressFormModal from '../AddressFormModal/AddressFormModal';
import AddressDeleteModal from '../AddressDeleteModal/AddressDeleteModal';
import { useAddresses } from '../hooks/useAddresses';
import './styles.module.scss';

export default function AddressTab() {
  const model = useAddresses();
  const [modal, setModal] = useState(null);
  function open(kind, address) { model.action.clearError(); setModal({ kind, address }); }
  return <section className="address-tab"><header><h2>Sổ địa chỉ</h2>
    <button className="customer-primary" disabled={!model.data} onClick={() => open('form')}>Thêm địa chỉ mới</button></header>
    {model.loading ? <p role="status">Đang tải địa chỉ…</p> : model.error ? <p role="alert">{model.error} <button onClick={model.retry}>Thử lại</button></p> :
      !model.addresses.length ? <p>Bạn chưa có địa chỉ giao hàng.</p> : model.addresses.map(item =>
        <article className="address-tab__entry" key={item.id}><strong>{item.recipientName}</strong> · {item.phone}
          <p>{item.fullAddress || item.streetAddress}</p><small>{item.type === 'home' ? 'Nhà riêng' : 'Văn phòng'}</small>
          {item.isDefault && <span className="address-tab__badge">Mặc định</span>}
          <div className="address-tab__actions"><button disabled={model.action.busy} onClick={() => open('form', item)}>Sửa</button>
            <button disabled={model.action.busy} onClick={() => open('delete', item)}>Xóa</button>
            {!item.isDefault && <button disabled={model.action.busy} onClick={() => model.makeDefault(item.id)}>Đặt mặc định</button>}</div></article>)}
    {modal?.kind === 'form' && <AddressFormModal model={model} address={modal.address} onClose={() => setModal(null)} />}
    {modal?.kind === 'delete' && <AddressDeleteModal model={model} address={modal.address} onClose={() => setModal(null)} />}
  </section>;
}
