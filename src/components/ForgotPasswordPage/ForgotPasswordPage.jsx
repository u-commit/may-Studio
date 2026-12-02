import usePasswordReset from './hooks/usePasswordReset.js';
import { FiUser } from 'react-icons/fi';
import { IoEyeOffSharp, IoEyeSharp } from 'react-icons/io5';
import MyHeader from '../Header/Header';
import Button from '../Button/Button';
import styles from './styles.module.scss';
const {
  page: pageClass,
  accountHeading: accountHeadingClass,
  content: contentClass,
  resetPanel: resetPanelClass,
  message: messageClass,
  submitBtn: submitBtnClass,
  description: descriptionClass,
  form: formClass,
  field: fieldClass,
  contact: contactClass,
  passwordControl: passwordControlClass,
  passwordToggle: passwordToggleClass,
  resend: resendClass,
  error: errorClass,
  back: backClass,
} = styles;
export default function ForgotPasswordPage() {
  const {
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
  } = usePasswordReset();
  return (
    <div className={pageClass}>
      <MyHeader transparent={false} />
      <div className={accountHeadingClass}>
        <FiUser aria-hidden='true' /> TÀI KHOẢN CỦA TÔI
      </div>
      <main className={contentClass}>
        <section className={resetPanelClass} aria-labelledby='reset-title'>
          <h1 id='reset-title'>Đặt lại mật khẩu</h1>
          {complete ? (
            <>
              <p className={messageClass}>{message}</p>
              <Button
                content='ĐĂNG NHẬP'
                type='button'
                isPrimary
                className={submitBtnClass}
                onClick={openLogin}
              />
            </>
          ) : (
            <>
              <p className={descriptionClass}>
                Quên mật khẩu? Nhập email hoặc số điện thoại đã đăng ký để nhận
                mã xác minh và tạo mật khẩu mới.
              </p>
              <form
                className={formClass}
                onSubmit={challenge ? submit : sendCode}
                noValidate
              >
                {!challenge ? (
                  <label className={fieldClass} htmlFor='reset-identifier'>
                    Email hoặc số điện thoại *
                    <input
                      id='reset-identifier'
                      type='text'
                      autoComplete='username'
                      value={identifier}
                      onChange={(event) => setIdentifier(event.target.value)}
                      disabled={busy}
                    />
                  </label>
                ) : (
                  <>
                    <p className={contactClass}>
                      Mã xác minh đã gửi tới <strong>{identifier}</strong>
                    </p>
                    <label className={fieldClass} htmlFor='reset-code'>
                      Mã xác minh *
                      <input
                        id='reset-code'
                        inputMode='numeric'
                        autoComplete='one-time-code'
                        maxLength={6}
                        value={code}
                        onChange={(event) => setCode(event.target.value)}
                        disabled={busy}
                      />
                    </label>
                    <label className={fieldClass} htmlFor='new-password'>
                      Mật khẩu mới *
                      <span className={passwordControlClass}>
                        <input
                          id='new-password'
                          type={showPassword ? 'text' : 'password'}
                          autoComplete='new-password'
                          value={password}
                          onChange={(event) => setPassword(event.target.value)}
                          disabled={busy}
                        />
                        <button
                          type='button'
                          className={passwordToggleClass}
                          onClick={() => setShowPassword((value) => !value)}
                          aria-label={
                            showPassword
                              ? 'Ẩn mật khẩu mới'
                              : 'Hiện mật khẩu mới'
                          }
                          aria-pressed={showPassword}
                        >
                          {showPassword ? (
                            <IoEyeOffSharp aria-hidden='true' />
                          ) : (
                            <IoEyeSharp aria-hidden='true' />
                          )}
                        </button>
                      </span>
                    </label>
                    <label className={fieldClass} htmlFor='confirm-password'>
                      Xác nhận mật khẩu mới *
                      <span className={passwordControlClass}>
                        <input
                          id='confirm-password'
                          type={showConfirmPassword ? 'text' : 'password'}
                          autoComplete='new-password'
                          value={confirmPassword}
                          onChange={(event) =>
                            setConfirmPassword(event.target.value)
                          }
                          disabled={busy}
                        />
                        <button
                          type='button'
                          className={passwordToggleClass}
                          onClick={() =>
                            setShowConfirmPassword((value) => !value)
                          }
                          aria-label={
                            showConfirmPassword
                              ? 'Ẩn mật khẩu xác nhận'
                              : 'Hiện mật khẩu xác nhận'
                          }
                          aria-pressed={showConfirmPassword}
                        >
                          {showConfirmPassword ? (
                            <IoEyeOffSharp aria-hidden='true' />
                          ) : (
                            <IoEyeSharp aria-hidden='true' />
                          )}
                        </button>
                      </span>
                    </label>
                    <Button
                      content='Gửi mã khác'
                      type='button'
                      variant='ghost'
                      size='compact'
                      className={resendClass}
                      onClick={sendCode}
                      disabled={busy}
                    />
                  </>
                )}
                {message && (
                  <p
                    className={isError ? errorClass : messageClass}
                    role={isError ? 'alert' : 'status'}
                  >
                    {message}
                  </p>
                )}
                <Button
                  content={
                    busy
                      ? 'Đang xử lý...'
                      : challenge
                        ? 'ĐẶT LẠI MẬT KHẨU'
                        : 'GỬI MÃ XÁC MINH'
                  }
                  type='submit'
                  isPrimary
                  className={submitBtnClass}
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
            className={backClass}
            onClick={() => navigate('/')}
          />
        </section>
      </main>
    </div>
  );
}
