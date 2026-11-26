import { useState } from 'react';
import { FiUser } from 'react-icons/fi';
import { IoEyeOffSharp, IoEyeSharp } from 'react-icons/io5';
import { useNavigate } from 'react-router-dom';
import MyHeader from '../Header/Header';
import Button from '../Button/Button';
import { requestPasswordReset, resetPassword } from '../../apis/customerService';
import { contactError, passwordError } from '../../utils/customerValidation';
import { SideBarContext } from '../../contexts/SideBarContext.js';
import { useContext } from 'react';
import styles from './styles.module.scss';

export default function ForgotPasswordPage() {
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
      setMessage(result.debugOtp
        ? `Mã xác minh thử nghiệm: ${result.debugOtp}`
        : 'Nếu tài khoản tồn tại, hướng dẫn đặt lại mật khẩu sẽ được gửi.');
    } catch (error) {
      setIsError(true);
      setMessage(error.message || 'Không thể gửi yêu cầu. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }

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
      await resetPassword({ challengeId: challenge.challengeId, code, password });
      setComplete(true);
      setChallenge(null);
      setMessage('Mật khẩu đã được đặt lại. Hãy đăng nhập bằng mật khẩu mới.');
    } catch (error) {
      setIsError(true);
      setMessage(error.message || 'Không thể đặt lại mật khẩu. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }

  function openLogin() {
    setType('login');
    setIsOpen(false);
    navigate('/account');
  }

  return (
    <div className={styles.page}>
      <MyHeader transparent={false} />
      <div className={styles.accountHeading}><FiUser aria-hidden="true" /> TÀI KHOẢN CỦA TÔI</div>
      <main className={styles.content}>
        <section className={styles.resetPanel} aria-labelledby="reset-title">
          <h1 id="reset-title">Đặt lại mật khẩu</h1>
          {complete ? (
            <>
              <p className={styles.message}>{message}</p>
              <Button
                content='ĐĂNG NHẬP'
                type='button'
                isPrimary
                className={styles.submitBtn}
                onClick={openLogin}
              />
            </>
          ) : (
            <>
              <p className={styles.description}>Quên mật khẩu? Nhập email hoặc số điện thoại đã đăng ký để nhận mã xác minh và tạo mật khẩu mới.</p>
              <form className={styles.form} onSubmit={challenge ? submit : sendCode} noValidate>
                {!challenge ? (
                  <label className={styles.field} htmlFor="reset-identifier">Email hoặc số điện thoại *
                    <input id="reset-identifier" type="text" autoComplete="username" value={identifier}
                      onChange={event => setIdentifier(event.target.value)} disabled={busy} />
                  </label>
                ) : (
                  <>
                    <p className={styles.contact}>Mã xác minh đã gửi tới <strong>{identifier}</strong></p>
                    <label className={styles.field} htmlFor="reset-code">Mã xác minh *
                      <input id="reset-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
                        onChange={event => setCode(event.target.value)} disabled={busy} />
                    </label>
                    <label className={styles.field} htmlFor="new-password">Mật khẩu mới *
                      <span className={styles.passwordControl}>
                        <input id="new-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={password}
                          onChange={event => setPassword(event.target.value)} disabled={busy} />
                        <button type="button" className={styles.passwordToggle} onClick={() => setShowPassword(value => !value)}
                          aria-label={showPassword ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'} aria-pressed={showPassword}>
                          {showPassword ? <IoEyeOffSharp aria-hidden="true" /> : <IoEyeSharp aria-hidden="true" />}
                        </button>
                      </span>
                    </label>
                    <label className={styles.field} htmlFor="confirm-password">Xác nhận mật khẩu mới *
                      <span className={styles.passwordControl}>
                        <input id="confirm-password" type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" value={confirmPassword}
                          onChange={event => setConfirmPassword(event.target.value)} disabled={busy} />
                        <button type="button" className={styles.passwordToggle} onClick={() => setShowConfirmPassword(value => !value)}
                          aria-label={showConfirmPassword ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'} aria-pressed={showConfirmPassword}>
                          {showConfirmPassword ? <IoEyeOffSharp aria-hidden="true" /> : <IoEyeSharp aria-hidden="true" />}
                        </button>
                      </span>
                    </label>
                    <Button
                      content='Gửi mã khác'
                      type='button'
                      variant='ghost'
                      size='compact'
                      className={styles.resend}
                      onClick={sendCode}
                      disabled={busy}
                    />
                  </>
                )}
                {message && <p className={isError ? styles.error : styles.message} role={isError ? 'alert' : 'status'}>{message}</p>}
                <Button
                  content={busy ? 'Đang xử lý...' : challenge ? 'ĐẶT LẠI MẬT KHẨU' : 'GỬI MÃ XÁC MINH'}
                  type='submit'
                  isPrimary
                  className={styles.submitBtn}
                  disabled={busy}
                />
              </form>
            </>
          )}
          <Button
            content='Quay lại cửa hàng'
            type='button'
            variant='ghost'
            size='compact'
            className={styles.back}
            onClick={() => navigate('/')}
          />
        </section>
      </main>
    </div>
  );
}
