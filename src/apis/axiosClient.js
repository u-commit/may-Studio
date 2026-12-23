import axios from 'axios';
import { AUTH_EXPIRED_EVENT, SESSION_KEY } from '../contexts/authContext.js';
import { getJSON, removeItem } from '../utils/storage.js';
import { normalizeApiError } from './apiError.js';

const axiosClient = axios.create({
  baseURL: import.meta.env?.VITE_API_URL?.trim() || 'https://be-project-reactjs.onrender.com/api/v1',
  timeout: 30000,
});

axiosClient.interceptors.request.use((config) => {
  const url = String(config.url ?? '').split('?')[0].replace(/\/$/, '');
  const isPublicEndpoint = ['/product', '/login', '/register'].includes(url);
  const session = getJSON(SESSION_KEY, null);
  if (session?.token && !isPublicEndpoint) config.headers.Authorization = `Bearer ${session.token}`;
  return config;
});

/** Thực hiện xử lý wait. */
const wait = (milliseconds, signal) => new Promise((resolve, reject) => {
  const timer = setTimeout(resolve, milliseconds);
  signal?.addEventListener('abort', () => {
    clearTimeout(timer);
    reject(normalizeApiError({ code: 'cancelled', name: 'CanceledError' }));
  }, { once: true });
});

axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config ?? {};
    const method = String(config.method ?? 'get').toLowerCase();
    const loginRequest = /\/login\/?(?:\?.*)?$/i.test(String(config.url ?? ''));
    const hadToken = Boolean(config.headers?.Authorization);
    if (error.response?.status === 401 && hadToken && !loginRequest) {
      removeItem(SESSION_KEY);
      if (typeof window !== 'undefined') window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }

    const canRetry = method === 'get' && !config.signal?.aborted && !axios.isCancel(error) &&
      (!error.response || [502, 503, 504].includes(error.response.status));
    config.__retryCount = config.__retryCount ?? 0;
    if (canRetry && config.__retryCount < 3) {
      config.__retryCount += 1;
      try {
        await wait(2000 * 2 ** (config.__retryCount - 1), config.signal);
        return axiosClient(config);
      } catch (retryError) {
        if (retryError?.code === 'cancelled') throw retryError;
        // A retry response is already normalized by this interceptor.
        throw retryError;
      }
    }
    const normalized = normalizeApiError(error);
    if (error.response?.status === 401 && loginRequest) {
      normalized.code = 'client';
      normalized.message = error.response?.data?.message || error.message || 'Thông tin đăng nhập chưa chính xác.';
    }
    throw normalized;
  }
);

export default axiosClient;
