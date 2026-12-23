import axiosClient from './axiosClient.js';
import { normalizeApiError } from './apiError.js';
import { getJSON, setJSON } from '../utils/storage.js';

const CACHE_KEY = 'may-studio-product-cache';
const CACHE_TTL = 60_000;
const PRODUCT_REQUEST_TIMEOUT = 65_000;
const memoryCache = new Map();
const pending = new Map();
/** Thực hiện xử lý bộ nhớ đệm key. */
const cacheKey = (params) => JSON.stringify(Object.fromEntries(Object.entries(params ?? {}).sort(([a], [b]) => a.localeCompare(b))));
/** Kiểm tra sản phẩm dữ liệu gửi lên. */
const isProductPayload = (data) => Array.isArray(data) || Array.isArray(data?.contents) || Array.isArray(data?.products) || Array.isArray(data?.data?.contents) || Array.isArray(data?.data?.products) || Array.isArray(data?.data);

/** Đọc bộ nhớ đệm. */
function readCache(key) {
  const memory = memoryCache.get(key);
  if (memory) return memory;
  const saved = getJSON(CACHE_KEY, {});
  const entry = saved?.[key];
  if (!Number.isFinite(entry?.savedAt) || !isProductPayload(entry.data)) return null;
  memoryCache.set(key, entry);
  return entry;
}

/** Lấy cached danh sách sản phẩm. */
export function getCachedProducts(params) {
  const entry = readCache(cacheKey(params));
  return entry && { data: entry.data, stale: Date.now() - entry.savedAt >= CACHE_TTL };
}

/** Đăng ký lắng nghe. */
function subscribe(request, signal) {
  if (!signal) return request;
  return new Promise((resolve, reject) => {
    /** Thực hiện xử lý abort. */
    const abort = () => reject(normalizeApiError({ code: 'ERR_CANCELED' }));
    signal.addEventListener('abort', abort, { once: true });
    request.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

/** Lấy sản phẩm. */
const getProduct = async (params = {}, { force = false, signal } = {}) => {
  if (signal?.aborted) throw normalizeApiError({ code: 'ERR_CANCELED' });
  const key = cacheKey(params);
  const cached = readCache(key);
  if (!force && cached && Date.now() - cached.savedAt < CACHE_TTL) return cached.data;
  if (pending.has(key)) return subscribe(pending.get(key), signal);

  // The request is shared across pages. Cancelling a subscriber must not cancel the download.
  const request = axiosClient.get('/product', { params, timeout: PRODUCT_REQUEST_TIMEOUT }).then((response) => {
    const data = response.data;
    if (!isProductPayload(data)) throw new Error('API không trả về danh sách sản phẩm hợp lệ.');
    const entry = { data, savedAt: Date.now() };
    memoryCache.set(key, entry);
    const saved = getJSON(CACHE_KEY, {});
    setJSON(CACHE_KEY, { ...saved, [key]: entry });
    return data;
  }).catch((error) => {
    if (cached && ['network', 'timeout', 'server'].includes(error.code)) {
      return { products: cached.data, stale: true };
    }
    throw error;
  }).finally(() => pending.delete(key));
  pending.set(key, request);
  return subscribe(request, signal);
};

export { getProduct, CACHE_TTL };
