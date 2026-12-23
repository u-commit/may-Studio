import { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SideBarContext } from './SideBarContext';
import { useRequest } from '../components/CustomerProfile/hooks/useCustomerProfile';
import { codeError, contactError, nameError, passwordError } from '../utils/customerValidation';
import * as api from '../apis/customerService';
import { addRegisteredCustomer } from '../utils/customerStore';
import { AuthContext } from './authContext';

/** Quản lý trạng thái và thao tác auth cho component. */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth cần được dùng bên trong AuthProvider.');
  return context;
}

/** Quản lý trạng thái và thao tác login biểu mẫu cho component. */
export function useLoginForm(onSuccess) {
  const [registering, setRegistering] = useState(false);
  const [method, setMethod] = useState('email');
  const [step, setStep] = useState('contact');
  const [form, setForm] = useState({});
  const [challenge, setChallenge] = useState(null);
  const [grant, setGrant] = useState('');
  const [issues, setIssues] = useState({});
  const { signIn } = useAuth();
  const sidebar = useContext(SideBarContext);
  const navigate = useNavigate();
  const action = useRequest();
  /** Đặt lại. */
  function reset(next, channel = 'email') {
    setRegistering(next); setStep('contact'); setMethod(channel); setForm({}); setIssues({}); setGrant(''); setChallenge(null); action.clearError();
  }
  /** Thực hiện chức năng finish. */
  function finish(response) {
    const user = { role: 'user', ...response.customer };
    signIn({ token: response.accessToken, user });
    if (registering) addRegisteredCustomer(user);
    sidebar?.setIsOpen(false);
    if (user.role === 'admin') navigate('/admin');
    else if (onSuccess) onSuccess();
    else navigate('/', { replace: true });
  }
  /** Gửi. */
  async function send() {
    const next = await action.run(() => api.register({ method, [method]: form.identifier }));
    if (next) { setStep('code'); setChallenge(next); setForm(old => ({ ...old, code: '' })); }
  }
  /** Gửi. */
  async function submit(e) {
    e.preventDefault();
    let errors;
    if (!registering) errors = { identifier: contactError(form.identifier?.includes('@') ? 'email' : 'phone', form.identifier), password: !form.password && 'Nhập mật khẩu.' };
    else if (step === 'contact') errors = { identifier: contactError(method, form.identifier) };
    else if (step === 'code') errors = { code: codeError(form.code) };
    else errors = { fullName: nameError(form.fullName), password: passwordError(form.password) };
    setIssues(errors);
    if (Object.values(errors).some(Boolean)) return;
    if (!registering) {
      const result = await action.run(() => api.login({ identifier: form.identifier, password: form.password }), 'Đăng nhập thành công.');
      if (result) finish(result);
    } else if (step === 'contact') await send();
    else if (step === 'code') {
      const result = await action.run(() => api.verifyOtp({ purpose: 'register', challengeId: challenge.challengeId, code: form.code }));
      if (result) { setGrant(result.registrationToken); setStep('password'); }
    } else {
      const result = await action.run(() => api.register({ registrationToken: grant, fullName: form.fullName, password: form.password }), 'Đã tạo tài khoản.');
      if (result) finish(result);
    }
  }
  return { registering, step, form, setForm, method, reset, submit, send, action, issues };
}
