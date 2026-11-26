import { useAddressForm } from '../hooks/useAddresses';
import Modal from '../Modal/Modal';
import './styles.module.scss';


export default function AddressFormModal({ address, model, onClose, onSaved }) {
  const { form, issues, province, district, change, submit } = useAddressForm(address, model, onSaved, onClose);
  function field(key, label, options) {
    const props = { value: form[key], 'aria-invalid': !!issues[key], onChange: e => change(key, e.target.value) };
    return <label>{label}{options ? <select {...props} disabled={!options.length}><option value="">Chọn {label.toLowerCase()}</option>
      {options.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select> :
      <input {...props} type={key === 'phone' ? 'tel' : 'text'} />}{issues[key] && <small role="alert">{issues[key]}</small>}</label>;
  }
  return <Modal title={address ? 'Sửa địa chỉ' : 'Thêm địa chỉ mới'} onClose={onClose} busy={model.action.busy}>
    <form className="customer-form address-form" onSubmit={submit}>
      {field('recipientName', 'Tên người nhận')}{field('phone', 'Số điện thoại người nhận')}
      {field('provinceId', 'Tỉnh/Thành', model.locations)}{field('districtId', 'Quận/Huyện', province?.districts || [])}
      {field('wardId', 'Phường/Xã', district?.wards || [])}{field('streetAddress', 'Địa chỉ cụ thể')}
      {field('type', 'Loại địa chỉ', [{ id: 'home', name: 'Nhà riêng' }, { id: 'office', name: 'Văn phòng' }])}
      <label className="address-form__default"><input type="checkbox" checked={form.isDefault || !model.addresses.length}
        disabled={address?.isDefault || !model.addresses.length} onChange={e => change('isDefault', e.target.checked)} />Đặt làm mặc định</label>
      {model.action.error && <small role="alert">{model.action.error}</small>}
      <button className="customer-primary" disabled={model.action.busy}>Lưu địa chỉ</button>
    </form></Modal>;
}
