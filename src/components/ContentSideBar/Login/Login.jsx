import useLogin from './hooks/useLogin.js';
import Button from '../../Button/Button';
import InputCommon from '../../InputCommon/InputCommon';
import styles from './styles.module.scss';
const {
  pageMode: pageModeClass,
  titleRegister: titleRegisterClass,
  testOtp: testOtpClass,
  resendOtp: resendOtpClass,
  loginError: loginErrorClass,
} = styles;
function LogIn({ pageMode = false }) {
  const {
    container,
    title,
    remember,
    lostpw,
    actions,
    fullWidth,
    nameFields,
    registerNote,
    registerSubmit,
    loginSubmit,
    switchMode,
  } = styles;
  const {
    isRegister,
    challenge,
    resendCode,
    openPasswordReset,
    formik,
    handleToggle,
  } = useLogin();
  return (
    <div className={`${container} ${pageMode ? pageModeClass : ''}`}>
      <div className={`${title} ${isRegister ? titleRegisterClass : ''}`}>
        {isRegister ? 'Đăng ký' : 'Đăng nhập'}
      </div>
      <form onSubmit={formik.handleSubmit} autoComplete='new-password'>
        {isRegister && (
          <div className={nameFields}>
            <InputCommon
              id='firstName'
              label='Họ và tên đệm'
              formik={formik}
              autoComplete='off'
            />
            <InputCommon
              id='lastName'
              label='Tên'
              formik={formik}
              autoComplete='off'
            />
          </div>
        )}
        <InputCommon
          id='email'
          label={isRegister ? 'Email' : 'Email hoặc số điện thoại'}
          type={isRegister ? 'email' : 'text'}
          disabled={Boolean(challenge)}
          isRequired={isRegister}
          autoComplete={isRegister ? 'email' : 'username'}
          formik={formik}
        />
        {isRegister && (
          <InputCommon
            id='phone'
            label='Số điện thoại'
            type='tel'
            autoComplete='tel'
            isRequired
            formik={formik}
          />
        )}
        <InputCommon
          id='password'
          label='Mật khẩu'
          type='password'
          isRequired
          autoComplete='new-password'
          formik={formik}
        />
        {isRegister && !challenge && (
          <InputCommon
            id='cfmpassword'
            label='Xác nhận mật khẩu'
            type='password'
            isRequired
            formik={formik}
          />
        )}
        {challenge && (
          <>
            <InputCommon
              id='code'
              label='Mã xác minh'
              inputMode='numeric'
              autoComplete='one-time-code'
              isRequired
              formik={formik}
            />
            {challenge.debugOtp && (
              <p className={testOtpClass}>
                Mã thử nghiệm: <strong>{challenge.debugOtp}</strong>
              </p>
            )}
            <button
              type='button'
              className={resendOtpClass}
              disabled={formik.isSubmitting}
              onClick={resendCode}
            >
              Gửi lại mã
            </button>
          </>
        )}
        {formik.status && (
          <p className={loginErrorClass} role='alert'>
            {formik.status}
          </p>
        )}
        {isRegister && !challenge && (
          <p className={registerNote}>
            Bằng việc đăng ký, bạn đồng ý với{' '}
            <a href='/privacy-policy'>chính sách bảo vệ quyền riêng tư</a> của
            JetPay.
          </p>
        )}
        {!isRegister && (
          <label className={remember}>
            <input type='checkbox' />
            <span>Ghi nhớ đăng nhập</span>
          </label>
        )}
        <div className={actions}>
          <Button
            content={
              formik.isSubmitting
                ? 'Đang xử lý...'
                : isRegister
                  ? challenge
                    ? 'Xác minh và tạo tài khoản'
                    : 'Tạo tài khoản'
                  : 'Đăng nhập'
            }
            type='submit'
            disabled={formik.isSubmitting}
            className={
              isRegister
                ? `${fullWidth} ${registerSubmit}`
                : `${fullWidth} ${loginSubmit}`
            }
          />
        </div>
        <div className={actions}>
          <Button
            content={
              isRegister
                ? 'Đã có tài khoản? Đăng nhập'
                : 'Chưa có tài khoản? Đăng ký'
            }
            isPrimary={false}
            type='button'
            disabled={formik.isSubmitting}
            onClick={handleToggle}
            className={`${fullWidth} ${switchMode}`}
          />
        </div>
      </form>
      {!isRegister && (
        <button type='button' className={lostpw} onClick={openPasswordReset}>
          Quên mật khẩu?
        </button>
      )}
    </div>
  );
}
export default LogIn;
