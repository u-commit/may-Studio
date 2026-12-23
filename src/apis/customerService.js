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
/** Gửi yêu cầu. */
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
/** Thực hiện chức năng call. */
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
/** Đăng ký. */
export const register = data => call('register', data);
/** Xác minh mã OTP. */
export const verifyOtp = data => call('verifyOtp', data);
/** Đăng nhập. */
export const login = data => call('login', data);
/** Gửi yêu cầu mật khẩu reset. */
export const requestPasswordReset = identifier => call('requestPasswordReset', { identifier });
/** Đặt lại mật khẩu. */
export const resetPassword = data => call('resetPassword', data);
/** Lấy hồ sơ. */
export const getProfile = () => call('getProfile');
/** Cập nhật hồ sơ. */
export const updateProfile = data => call('updateProfile', data);
/** Thực hiện xử lý upload ảnh đại diện. */
export const uploadAvatar = avatar => call('uploadAvatar', { avatar });
/** Thực hiện xử lý change email. */
export const changeEmail = (email, toastContainerId) => call('changeEmail', { email }, undefined, toastContainerId);
/** Xác minh email. */
export const verifyEmail = data => call('verifyEmail', data);
/** Thực hiện xử lý change số điện thoại. */
export const changePhone = (phone, toastContainerId) => call('changePhone', { phone }, undefined, toastContainerId);
/** Xác minh số điện thoại. */
export const verifyPhone = data => call('verifyPhone', data);
/** Lấy locations. */
export const getLocations = () => call('getLocations');
/** Liệt kê danh sách địa chỉ. */
export const listAddresses = () => call('listAddresses');
/** Tạo địa chỉ. */
export const createAddress = data => call('createAddress', data);
/** Cập nhật địa chỉ. */
export const updateAddress = (id, data) => call('updateAddress', data, id);
/** Xóa địa chỉ. */
export const deleteAddress = id => call('deleteAddress', undefined, id);
/** Cập nhật default địa chỉ. */
export const setDefaultAddress = id => call('setDefaultAddress', undefined, id);
/** Tạo đơn hàng. */
export const createOrder = data => call('createOrder', data);
/** Liệt kê danh sách đơn hàng. */
export const listOrders = () => call('listOrders');

/** Liệt kê registered profiles for quản trị viên. */
export async function listRegisteredProfilesForAdmin() {
  if (!__CUSTOMER_USE_MOCK__) return [];
  const { items } = await call('listRegisteredProfilesForAdmin');
  return items;
}

// The current storefront uses /login and /register on its existing backend.
// Locally, use the same customer records as the profile and administration screens.
/** Thực hiện chức năng storefront login. */
export async function storefrontLogin(credentials) {
  if (!__CUSTOMER_USE_MOCK__) {
    const legacy = await import('./authService');
    return legacy.login(credentials);
  }
  return login({ identifier: credentials.username, password: credentials.password });
}

/** Thực hiện chức năng storefront register. */
export async function storefrontRegister(credentials) {
  if (!__CUSTOMER_USE_MOCK__) {
    const legacy = await import('./authService');
    return legacy.register(credentials);
  }
  const method = credentials.username.includes('@') ? 'email' : 'phone';
  return register({ method, [method]: credentials.username });
}
