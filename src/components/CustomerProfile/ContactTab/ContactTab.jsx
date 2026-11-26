import { useState } from 'react';
import { maskContact } from '../../../utils/customerValidation';
import VerifyContactModal from '../VerifyContactModal/VerifyContactModal';
import './styles.module.scss';

export default function ContactTab({ model }) {
  const [method, setMethod] = useState(null);
  return <section className="contact-tab"><h2>Thông tin liên hệ</h2>
    {Object.entries({ email: 'Email', phone: 'Số điện thoại' }).map(([key, label]) =>
      <div className="contact-tab__row" key={key}><div><strong>{label}</strong><p>{maskContact(key, model.profile[key])}</p></div>
        <button onClick={() => { model.action.clearError(); setMethod(key); }}>{(model.profile[key] ? 'Đổi ' : 'Thêm ') + label.toLowerCase()}</button></div>)}
    {method && <VerifyContactModal method={method} model={model} onClose={() => setMethod(null)} />}
  </section>;
}
