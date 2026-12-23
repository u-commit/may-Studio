import { useContext, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import {
  storefrontLogin,
  storefrontRegister,
  verifyOtp,
  register,
} from '../../../../apis/customerService';
import {
  codeError,
  contactError,
  emailError,
  passwordError,
  phoneError,
  normalizePhone,
} from '../../../../utils/customerValidation';
import { addRegisteredCustomer } from '../../../../utils/customerStore';
import {
  DEMO_ADMIN_CREDENTIALS,
  DEMO_SHIPPER_CREDENTIALS,
} from '../../../../config/auth';
import { login as demoLogin } from '../../../../apis/authService';
import { useAuth } from '../../../../contexts/useAuth';
import { SideBarContext } from '../../../../contexts/SideBarContext.js';
import { ToastContext } from '../../../../contexts/ToastContext.js';
import { normalizeApiError } from '../../../../apis/apiError.js';
/** Đọc login phản hồi. */
function readLoginResponse(response, identifier) {
  const candidates = [];
  let current = response?.payload ?? response;
  for (
    let depth = 0;
    current && typeof current === 'object' && depth < 5;
    depth += 1
  ) {
    candidates.push(current);
    const nested = current.data ?? current.result ?? current.payload;
    if (!nested || nested === current) break;
    current = nested;
  }
  /** Tìm giá trị. */
  const findValue = (selector) =>
    candidates.map(selector).find((value) => value != null);
  const token =
    findValue(
      (value) =>
        value.token ?? value.accessToken ?? value.access_token ?? value.jwt
    ) ?? response?.headerToken;
  const apiUser = findValue(
    (value) =>
      value.user ??
      value.account ??
      value.customer ??
      value.profile ??
      value.userInfo
  );
  const userRecord =
    apiUser && typeof apiUser === 'object'
      ? apiUser
      : (candidates.find(
          (value) =>
            value.role != null ||
            value.roleName != null ||
            value.username != null ||
            value.email != null
        ) ?? {});
  const user = {
    ...userRecord,
    email: userRecord.email ?? (!emailError(identifier) ? identifier : null),
    username: userRecord.username ?? userRecord.email ?? identifier,
    role: userRecord.role ?? userRecord.roleName ?? 'user',
  };
  return {
    token,
    user,
  };
}
/** Quản lý trạng thái và thao tác login cho component. */
export default function useLogin() {
  const [isRegister, setIsRegister] = useState(false);
  const [challenge, setChallenge] = useState(null);
  const pending = useRef(false);
  const { toast } = useContext(ToastContext);
  const { signIn } = useAuth();
  const { setIsOpen, setType } = useContext(SideBarContext);
  const navigate = useNavigate();
  const formik = useFormik({
    initialValues: {
      email: '',
      password: '',
      cfmpassword: '',
      code: '',
      fullName: '',
      firstName: '',
      lastName: '',
    },
    validationSchema: Yup.object({
      email: Yup.string()
        .required('Nhập email hoặc số điện thoại')
        .test(
          'contact',
          'Email hoặc số điện thoại chưa hợp lệ.',
          (value) =>
            !contactError(value?.includes('@') ? 'email' : 'phone', value)
        ),
      password: Yup.string()
        .min(6, 'Mật khẩu cần ít nhất 6 ký tự')
        .required('Vui lòng nhập mật khẩu'),
      ...(isRegister && {
        password: Yup.string()
          .required('Vui lòng nhập mật khẩu')
          .test(
            'strength',
            'Mật khẩu cần ít nhất 8 ký tự, có chữ và số.',
            (value) => !passwordError(value)
          ),
      }),
      ...(isRegister && {
        firstName: Yup.string().required('Nhập họ và tên đệm.'),
        lastName: Yup.string().required('Nhập tên.'),
        phone: Yup.string()
          .required('Nhập số điện thoại.')
          .test(
            'phone',
            'Số điện thoại chưa hợp lệ.',
            (value) => !phoneError(value)
          ),
        ...(challenge && {
          code: Yup.string()
            .required('Nhập mã xác minh.')
            .test('otp', 'Nhập mã gồm 6 chữ số.', (value) => !codeError(value)),
        }),
      }),
      cfmpassword: isRegister
        ? Yup.string()
            .oneOf([Yup.ref('password')], 'Mật khẩu xác nhận không khớp')
            .required('Vui lòng xác nhận mật khẩu')
        : Yup.string().notRequired(),
    }),
    onSubmit: async (values) => {
      if (pending.current) return;
      pending.current = true;
      formik.setStatus('');
      try {
        if (isRegister) {
          if (
            [
              DEMO_ADMIN_CREDENTIALS.email,
              DEMO_SHIPPER_CREDENTIALS.email,
            ].includes(values.email.trim().toLowerCase())
          ) {
            throw new Error(
              'Email quản trị được dành riêng, vui lòng dùng email khác để đăng ký.'
            );
          }
          let response;
          if (challenge) {
            const grant = challenge.registrationToken
              ? challenge
              : await verifyOtp({
                  challengeId: challenge.challengeId,
                  purpose: 'register',
                  code: values.code,
                });
            setChallenge({
              ...challenge,
              registrationToken: grant.registrationToken,
            });
            response = await register({
              registrationToken: grant.registrationToken,
              password: values.password,
              fullName: `${values.firstName} ${values.lastName}`.trim(),
              phone: normalizePhone(values.phone),
            });
          } else {
            response = await storefrontRegister({
              username: values.email.trim(),
              password: values.password,
            });
            if (response?.challengeId) {
              setChallenge(response);
              return;
            }
          }
          const result = response?.data ?? response;
          const account =
            result?.user ??
            result?.customer ??
            result?.account ??
            result?.data?.user ??
            result?.data ??
            result;
          addRegisteredCustomer({
            ...(account && typeof account === 'object' ? account : {}),
            email:
              account?.email ??
              (!emailError(values.email) ? values.email : null),
            username: account?.username || values.email.trim(),
          });
          setChallenge(null);
          toast('Đăng ký thành công. Hãy đăng nhập.');
          setIsRegister(false);
          formik.resetForm();
          return;
        }
        const normalizedEmail = values.email.trim().toLowerCase();
        if (normalizedEmail === DEMO_SHIPPER_CREDENTIALS.email) {
          const response = await demoLogin({
            email: normalizedEmail,
            password: values.password,
          });
          signIn(response.payload);
          setIsOpen(false);
          navigate('/shipper');
          return;
        }
        if (normalizedEmail === DEMO_ADMIN_CREDENTIALS.email) {
          if (values.password !== DEMO_ADMIN_CREDENTIALS.password) {
            throw new Error('Email hoặc mật khẩu quản trị không đúng.');
          }
          signIn({
            token: 'demo-admin-session',
            user: {
              email: DEMO_ADMIN_CREDENTIALS.email,
              role: 'admin',
              name: 'Quản trị viên',
            },
          });
          setIsOpen(false);
          navigate('/admin');
          return;
        }
        const response = await storefrontLogin({
          username: values.email.trim(),
          password: values.password,
        });
        const { token, user } = readLoginResponse(
          response,
          values.email.trim()
        );
        if (!token) {
          throw new Error(
            'API đăng nhập thành công nhưng không trả token. Kiểm tra phần Response của endpoint /login.'
          );
        }
        if (String(user.role ?? user.roleName).toLowerCase() === 'admin') {
          throw new Error('Tài khoản này không được phép vào trang quản trị.');
        }
        signIn({
          token,
          user,
        });
        setIsOpen(false);
        toast('Đăng nhập thành công.');
        navigate('/', { replace: true });
      } catch (error) {
        if (error.status && error.message) {
          formik.setStatus(error.message);
          toast(error.message);
          return;
        }
        const normalized = normalizeApiError(error);
        const message = ['network', 'timeout'].includes(normalized.code)
          ? `${normalized.message} Yêu cầu chưa được gửi thành công, bạn có thể thử lại.`
          : normalized.message;
        toast(message);
      } finally {
        pending.current = false;
      }
    },
  });
  /** Xử lý toggle. */
  const handleToggle = () => {
    setChallenge(null);
    setIsRegister((prev) => !prev);
    formik.resetForm({
      values: {
        email: '',
        password: '',
        cfmpassword: '',
        fullName: '',
        firstName: '',
        lastName: '',
        code: '',
      },
      errors: {},
      touched: {},
    });
  };
  /** Thực hiện chức năng resend code. */
  async function resendCode() {
    if (pending.current) return;
    pending.current = true;
    formik.setSubmitting(true);
    try {
      const next = await storefrontRegister({
        username: formik.values.email.trim(),
      });
      setChallenge(next);
      formik.setFieldValue('code', '');
      formik.setStatus('');
    } catch (error) {
      formik.setStatus(error.message);
    } finally {
      pending.current = false;
      formik.setSubmitting(false);
    }
  }
  /** Thực hiện chức năng open mật khẩu reset. */
  function openPasswordReset() {
    setIsOpen(false);
    setType('login');
    navigate('/forgot-password');
  }
  return {
    isRegister,
    challenge,
    resendCode,
    openPasswordReset,
    formik,
    handleToggle,
  };
}
