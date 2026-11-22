import axiosClient from './axiosClient.js';
import { getJSON, setJSON } from '../utils/storage.js';

const CACHE_KEY = 'may-studio-product-cache';
const CACHE_TTL = 60_000;
const memoryCache = new Map();
const pending = new Map();
const cacheKey = (params) => JSON.stringify(Object.fromEntries(Object.entries(params ?? {}).sort(([a], [b]) => a.localeCompare(b))));
const isProductPayload = (data) => Array.isArray(data) || Array.isArray(data?.contents) || Array.isArray(data?.products) || Array.isArray(data?.data?.contents) || Array.isArray(data?.data?.products) || Array.isArray(data?.data);

function readCache(key) {
  const memory = memoryCache.get(key);
  if (memory) return memory;
  const saved = getJSON(CACHE_KEY, {});
  const entry = saved?.[key];
  if (entry && isProductPayload(entry.data)) memoryCache.set(key, entry);
  return entry && isProductPayload(entry.data) ? entry : null;
}

const getProduct = async (params = {}, { force = false, signal } = {}) => {
  const key = cacheKey(params);
  const cached = readCache(key);
  if (!force && cached && Date.now() - cached.savedAt < CACHE_TTL) return cached.data;
  if (pending.has(key)) return pending.get(key);

  const request = axiosClient.get('/product', { params, signal }).then((response) => {
    const data = response.data;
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
  return request;
};

export { getProduct, CACHE_TTL };
