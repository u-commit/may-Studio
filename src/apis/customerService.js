import { toast } from 'react-toastify';
import { SESSION_KEY, AUTH_EXPIRED_EVENT } from '../contexts/authContext';
import { DEMO_ADMIN_CREDENTIALS } from '../config/auth';
import { getJSON } from '../utils/storage';
import { clearCart } from '../utils/cartStore';

const contract = {
  register: ['POST', '/auth/register'], verifyOtp: ['POST', '/auth/verify-otp'], login: ['POST', '/auth/login'],
  requestPasswordReset: ['POST', '/auth/password/reset/request'], resetPassword: ['POST', '/auth/password/reset'],
  getProfile: ['GET', '/me'], updateProfile: ['PATCH', '/me'], uploadAvatar: ['POST', '/me/avatar'],
  changeEmail: ['POST', '/me/email/change'], verifyEmail: ['POST', '/me/email/verify'],
  changePhone: ['POST', '/me/phone/change'], verifyPhone: ['POST', '/me/phone/verify'],
  listAddresses: ['GET', '/me/addresses'], createAddress: ['POST', '/me/addresses'],
  updateAddress: ['PATCH', '/me/addresses/:id'], deleteAddress: ['DELETE', '/me/addresses/:id'],
  setDefaultAddress: ['PUT', '/me/addresses/:id/default'], getLocations: ['GET', '/locations'],
  createOrder: ['POST', '/orders'], listOrders: ['GET', '/orders'],
};
async function request(op, body, token, id) {
  const [method, template] = contract[op];
  if (!__CUSTOMER_API_URL__) throw new Error('Chưa cấu hình địa chỉ API.');
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  let payload;
  if (op === 'uploadAvatar') {
    payload = new FormData();
    if (body.avatar) payload.append('avatar', body.avatar);
    else payload.append('remove', 'true');
  } else if (body) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const url = __CUSTOMER_API_URL__.replace(/\/$/, '') + template.replace(':id', encodeURIComponent(id));
  const response = await fetch(url, { method, headers, body: payload });
  const data = response.status === 204 ? {} : await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error?.message || 'Yêu cầu thất bại.'), data.error, { status: response.status });
  return data;
}
async function call(op, body, id, toastContainerId) {
  const token = getJSON(SESSION_KEY, null)?.token;
  try {
    if (__CUSTOMER_USE_MOCK__) {
      await new Promise(resolve => setTimeout(resolve, 300 + Math.floor(Math.random() * 501)));
      if (op === 'login' && body.identifier?.trim().toLowerCase() === DEMO_ADMIN_CREDENTIALS.email && body.password === DEMO_ADMIN_CREDENTIALS.password) {
        return { accessToken: 'demo-admin-session', customer: { role: 'admin', email: DEMO_ADMIN_CREDENTIALS.email, name: 'Quản trị viên' } };
      }
      const { handle } = await import('./mock/mockHandlers');
      const { debugOtp, ...result } = op === 'getLocations' ? { items: await handle(op, body, token, id) } : await handle(op, body, token, id);
      if (debugOtp) toast.info('Mã OTP (chỉ để thử): ' + debugOtp, { autoClose: 15000, containerId: toastContainerId });
      if (['requestPasswordReset', 'register'].includes(op) && debugOtp) return { ...result, debugOtp };
      return result;
    }
    const data = await request(op, body, token, id);
    if (op === 'createOrder') clearCart();
    return data;
  } catch (reason) {
    if (reason.status === 401 && !['login', 'register', 'verifyOtp'].includes(op) && getJSON(SESSION_KEY, null)?.token === token) {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    if (reason.status) throw reason;
    throw Object.assign(new Error(reason.message === 'Failed to fetch' ? 'Không thể kết nối. Vui lòng thử lại.' : reason.message), { status: 0 });
  }
}
export const register = data => call('register', data);
export const verifyOtp = data => call('verifyOtp', data);
export const login = data => call('login', data);
export const requestPasswordReset = identifier => call('requestPasswordReset', { identifier });
export const resetPassword = data => call('resetPassword', data);
export const getProfile = () => call('getProfile');
export const updateProfile = data => call('updateProfile', data);
export const uploadAvatar = avatar => call('uploadAvatar', { avatar });
export const changeEmail = (email, toastContainerId) => call('changeEmail', { email }, undefined, toastContainerId);
export const verifyEmail = data => call('verifyEmail', data);
export const changePhone = (phone, toastContainerId) => call('changePhone', { phone }, undefined, toastContainerId);
export const verifyPhone = data => call('verifyPhone', data);
export const getLocations = () => call('getLocations');
export const listAddresses = () => call('listAddresses');
export const createAddress = data => call('createAddress', data);
export const updateAddress = (id, data) => call('updateAddress', data, id);
export const deleteAddress = id => call('deleteAddress', undefined, id);
export const setDefaultAddress = id => call('setDefaultAddress', undefined, id);
export const createOrder = data => call('createOrder', data);
export const listOrders = () => call('listOrders');

export async function listRegisteredProfilesForAdmin() {
  if (!__CUSTOMER_USE_MOCK__) return [];
  const { items } = await call('listRegisteredProfilesForAdmin');
  return items;
}

// The current storefront uses /login and /register on its existing backend.
// Locally, use the same customer records as the profile and administration screens.
export async function storefrontLogin(credentials) {
  if (!__CUSTOMER_USE_MOCK__) {
    const legacy = await import('./authService');
    return legacy.login(credentials);
  }
  return login({ identifier: credentials.username, password: credentials.password });
}

export async function storefrontRegister(credentials) {
  if (!__CUSTOMER_USE_MOCK__) {
    const legacy = await import('./authService');
    return legacy.register(credentials);
  }
  const method = credentials.username.includes('@') ? 'email' : 'phone';
  return register({ method, [method]: credentials.username });
}
