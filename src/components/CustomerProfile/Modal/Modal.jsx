import { useEffect, useId, useRef } from 'react';
import { FiX } from 'react-icons/fi';
import './styles.module.scss';

export default function Modal({ title, onClose, busy = false, children }) {
  const ref = useRef(null);
  const heading = useId();
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog.showModal();
    return () => { dialog.close(); previous?.focus(); };
  }, []);
  function close() { if (!busy) onClose?.(); }
  return <dialog className="customer-modal" ref={ref} aria-modal="true" aria-labelledby={heading}
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === ref.current) close(); }}>
    <div className="customer-modal__body">
      <header className="customer-modal__heading"><h2 id={heading}>{title}</h2>
        {onClose && <button type="button" aria-label="Đóng" disabled={busy} onClick={close}><FiX /></button>}
      </header>{children}
    </div>
  </dialog>;
}
