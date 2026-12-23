import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  requestPasswordReset,
  resetPassword,
} from '../../../apis/customerService';
import { contactError, passwordError } from '../../../utils/customerValidation';
import { SideBarContext } from '../../../contexts/SideBarContext.js';
import { useContext } from 'react';
/** Quản lý trạng thái và thao tác mật khẩu reset cho component. */
export default function usePasswordReset() {
  const navigate = useNavigate();
  const { setIsOpen, setType } = useContext(SideBarContext);
  const [identifier, setIdentifier] = useState('');
  const [challenge, setChallenge] = useState(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);
  /** Gửi code. */
  async function sendCode(event) {
    event?.preventDefault();
    if (busy) return;
    const value = identifier.trim();
    const issue = contactError(value.includes('@') ? 'email' : 'phone', value);
    if (issue) {
      setIsError(true);
      setMessage(issue);
      return;
    }
    setBusy(true);
    setIsError(false);
    setMessage('');
    try {
      const result = await requestPasswordReset(value);
      setChallenge(result);
      setCode('');
      setMessage(
        result.debugOtp
          ? `Mã xác minh thử nghiệm: ${result.debugOtp}`
          : 'Nếu tài khoản tồn tại, hướng dẫn đặt lại mật khẩu sẽ được gửi.'
      );
    } catch (error) {
      setIsError(true);
      setMessage(error.message || 'Không thể gửi yêu cầu. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }
  /** Gửi. */
  async function submit(event) {
    event.preventDefault();
    if (!challenge || busy) return;
    if (!/^\d{6}$/.test(code)) {
      setIsError(true);
      setMessage('Nhập mã xác minh gồm 6 chữ số.');
      return;
    }
    const issue = passwordError(password);
    if (issue) {
      setIsError(true);
      setMessage(issue);
      return;
    }
    if (password !== confirmPassword) {
      setIsError(true);
      setMessage('Mật khẩu xác nhận không khớp.');
      return;
    }
    setBusy(true);
    setIsError(false);
    setMessage('');
    try {
      await resetPassword({
        challengeId: challenge.challengeId,
        code,
        password,
      });
      setComplete(true);
      setChallenge(null);
      setMessage('Mật khẩu đã được đặt lại. Hãy đăng nhập bằng mật khẩu mới.');
    } catch (error) {
      setIsError(true);
      setMessage(
        error.message || 'Không thể đặt lại mật khẩu. Vui lòng thử lại.'
      );
    } finally {
      setBusy(false);
    }
  }
  /** Thực hiện chức năng open login. */
  function openLogin() {
    setType('login');
    setIsOpen(false);
    navigate('/account');
  }
  return {
    navigate,
    identifier,
    setIdentifier,
    challenge,
    code,
    setCode,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    message,
    isError,
    busy,
    complete,
    sendCode,
    submit,
    openLogin,
  };
}
