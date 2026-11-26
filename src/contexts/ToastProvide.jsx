import { ToastContext } from './ToastContext.js';
import { toast } from 'react-toastify';
export const ToastProvider = ({ children }) => {
  const value = {
    toast,
  };
  return (
    <ToastContext value={value}>
      {children}
    </ToastContext>
  );
};
