import { ToastContext } from './ToastContext.js';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
export const ToastProvider = ({ children }) => {
  const value = {
    toast,
  };
  return (
    <ToastContext value={value}>
      {children}
      <ToastContainer />
    </ToastContext>
  );
};
