import { useContactVerification } from '../hooks/useCustomerProfile';
import Modal from '../Modal/Modal';
import './styles.module.scss';

export default function VerifyContactModal({ method, model, onClose }) {
  const { value, setValue, code, setCode, challenge, issue, label, seconds, expired, send, submit } = useContactVerification(method, model, onClose);
  return <Modal title={'Xác minh ' + label.toLowerCase()} busy={model.action.busy} onClose={onClose}>
    <form className="customer-form verify-contact" onSubmit={submit} noValidate>
      <label>{label} mới<input type={method === 'email' ? 'email' : 'tel'} value={value} disabled={!!challenge} onChange={e => setValue(e.target.value)} /></label>
      {challenge && <label>Mã xác minh<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e => setCode(e.target.value)} /></label>}
      {(issue || model.action.error || expired) && <small role="alert">{issue || model.action.error || 'Mã đã hết hạn. Vui lòng gửi lại mã.'}</small>}
      <div className="verify-contact__actions">
        {onClose && <button type="button" disabled={model.action.busy} onClick={onClose}>Hủy</button>}
        <button className="customer-primary" disabled={model.action.busy || expired}>{challenge ? 'Xác minh' : 'Gửi mã'}</button>
      </div>
      {challenge && <button type="button" disabled={seconds > 0 || model.action.busy} onClick={send}>{seconds > 0 ? 'Gửi lại sau ' + seconds + ' giây' : 'Gửi lại mã'}</button>}
    </form></Modal>;
}
