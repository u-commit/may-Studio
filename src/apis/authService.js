import axiosClient from './axiosClient.js';
import { DEMO_SHIPPER_CREDENTIALS } from '../config/auth.js';

const AUTH_ENDPOINTS = {
  register: '/register',
  login: '/login',
};

/** Đăng ký. */
export async function register(payload) {
  const response = await axiosClient.post(AUTH_ENDPOINTS.register, payload);
  return response.data;
}

/** Đăng nhập. */
export async function login(payload) {
  if (
    String(payload.email ?? payload.username ?? payload.identifier ?? '')
      .trim()
      .toLowerCase() === DEMO_SHIPPER_CREDENTIALS.email
  ) {
    if (payload.password !== DEMO_SHIPPER_CREDENTIALS.password)
      throw Object.assign(
        new Error('Email hoặc mật khẩu shipper không đúng.'),
        { status: 401 }
      );
    const { id, name, email } = DEMO_SHIPPER_CREDENTIALS;
    const user = { id, name, email };
    return {
      payload: {
        token: 'demo-shipper-session',
        user: { ...user, role: 'shipper' },
      },
    };
  }
  const response = await axiosClient.post(AUTH_ENDPOINTS.login, payload);
  const authorization =
    response.headers?.authorization ?? response.headers?.Authorization;
  return {
    payload: response.data,
    headerToken: authorization?.replace(/^Bearer\s+/i, ''),
  };
}
