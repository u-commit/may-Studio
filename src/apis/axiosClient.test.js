import test from 'node:test';
import assert from 'node:assert/strict';
import axiosClient from './axiosClient.js';
import { getCachedProducts, getProduct } from './productsService.js';
import { getJSON, resetMemoryStorage, setJSON, setItem } from '../utils/storage.js';
import { AUTH_EXPIRED_EVENT, SESSION_KEY } from '../contexts/authContext.js';

const response = (config, status, data = {}) => ({ config, response: { status, data, headers: {}, statusText: '' }, isAxiosError: true, message: `HTTP ${status}` });

test('retries GET twice on temporary server errors and then succeeds with exponential delays', async () => {
  const originalTimer = globalThis.setTimeout;
  const delays = [];
  let calls = 0;
  globalThis.setTimeout = (callback, delay) => { delays.push(delay); return originalTimer(callback, 0); };
  axiosClient.defaults.adapter = async (config) => {
    calls += 1;
    if (calls < 3) throw response(config, 503);
    return { config, status: 200, data: ['ok'], headers: {}, statusText: 'OK' };
  };
  try {
    assert.deepEqual((await axiosClient.get('/product')).data, ['ok']);
    assert.equal(calls, 3);
    assert.deepEqual(delays.slice(0, 2), [2000, 4000]);
  } finally { globalThis.setTimeout = originalTimer; }
});

test('does not retry client errors or POST requests', async () => {
  let calls = 0;
  axiosClient.defaults.adapter = async (config) => { calls += 1; throw response(config, config.method === 'post' ? 503 : 404); };
  await assert.rejects(axiosClient.get('/missing'), (error) => error.code === 'client');
  await assert.rejects(axiosClient.post('/login', {}), (error) => error.code === 'server');
  assert.equal(calls, 2);
});

test('keeps public product GET requests simple to avoid an unnecessary CORS preflight', async () => {
  const previousWindow = globalThis.window;
  const values = new Map();
  globalThis.window = { localStorage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) } };
  setJSON(SESSION_KEY, { token: 'saved-session' });
  axiosClient.defaults.adapter = async (config) => {
    assert.equal(config.headers.has('Authorization'), false);
    assert.equal(config.headers.has('Content-Type'), false);
    return { config, status: 200, data: [], headers: {}, statusText: 'OK' };
  };
  try {
    await axiosClient.get('/product', { params: { sortType: 0 } });
  } finally { globalThis.window = previousWindow; }
});

test('normalizes GET timeout and cancellation without retrying cancelled requests', async () => {
  const originalTimer = globalThis.setTimeout;
  globalThis.setTimeout = (callback) => originalTimer(callback, 0);
  let calls = 0;
  axiosClient.defaults.adapter = async (config) => { calls += 1; throw Object.assign(new Error('timeout'), { config, code: 'ECONNABORTED' }); };
  try {
    await assert.rejects(axiosClient.get('/timeout'), (error) => error.code === 'timeout');
    assert.equal(calls, 4);
    calls = 0;
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(axiosClient.get('/cancelled', { signal: controller.signal }), (error) => error.code === 'cancelled');
    assert.equal(calls, 0);
  } finally { globalThis.setTimeout = originalTimer; }
});

test('expires authenticated sessions on 401 but keeps the session for login failures', async () => {
  const previousWindow = globalThis.window;
  const values = new Map();
  const emitted = [];
  globalThis.window = { localStorage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) }, dispatchEvent: (event) => emitted.push(event.type) };
  setJSON(SESSION_KEY, { token: 'expired' });
  axiosClient.defaults.adapter = async (config) => { throw response(config, 401); };
  try {
    await assert.rejects(axiosClient.get('/private'), (error) => error.code === 'unauthorized');
    assert.equal(getJSON(SESSION_KEY, null), null);
    assert.ok(emitted.includes(AUTH_EXPIRED_EVENT));
    setJSON(SESSION_KEY, { token: 'still-here' });
    await assert.rejects(axiosClient.post('/login', {}), (error) => error.code === 'client');
    assert.equal(getJSON(SESSION_KEY, null).token, 'still-here');
  } finally { globalThis.window = previousWindow; }
});

test('coalesces product requests and returns stale cache after a server failure', async () => {
  resetMemoryStorage();
  const originalTimer = globalThis.setTimeout;
  globalThis.setTimeout = (callback) => originalTimer(callback, 0);
  let calls = 0;
  axiosClient.defaults.adapter = async (config) => { calls += 1; await Promise.resolve(); return { config, status: 200, data: [{ id: 'cache-1' }], headers: {}, statusText: 'OK' }; };
  try {
    const [first, second] = await Promise.all([getProduct({ cacheCase: 'coalesce' }, { force: true }), getProduct({ cacheCase: 'coalesce' }, { force: true })]);
    assert.deepEqual(first, second);
    assert.equal(calls, 1);
    await getProduct({ cacheCase: 'coalesce' });
    assert.equal(calls, 1);
    await getProduct({ cacheCase: 'coalesce' }, { force: true });
    assert.equal(calls, 2);
    await getProduct({ cacheCase: 'stale' }, { force: true });
    axiosClient.defaults.adapter = async (config) => { throw response(config, 503); };
    const stale = await getProduct({ cacheCase: 'stale' }, { force: true });
    assert.deepEqual(stale, { products: [{ id: 'cache-1' }], stale: true });
    setItem('may-studio-product-cache', '{broken json');
    axiosClient.defaults.adapter = async (config) => ({ config, status: 200, data: [], headers: {}, statusText: 'OK' });
    assert.deepEqual(await getProduct({ cacheCase: 'corrupt' }, { force: true }), []);
  } finally { globalThis.setTimeout = originalTimer; }
});

test('cancelling one product subscriber leaves the shared download and cache intact', async () => {
  const params = { cacheCase: 'subscriber-cancellation' };
  const controller = new AbortController();
  const products = [{ id: 'shared-product' }];
  const previousAdapter = axiosClient.defaults.adapter;
  let calls = 0;
  axiosClient.defaults.adapter = async (config) => {
    calls += 1;
    assert.equal(config.timeout, 65_000);
    controller.abort();
    return { config, status: 200, data: products, headers: {}, statusText: 'OK' };
  };
  try {
    const first = getProduct(params, { signal: controller.signal });
    const second = getProduct(params);
    await assert.rejects(first, (error) => error.code === 'cancelled');
    assert.deepEqual(await second, products);
    assert.equal(calls, 1);
    assert.deepEqual(getCachedProducts(params), { data: products, stale: false });
  } finally {
    axiosClient.defaults.adapter = previousAdapter;
  }
});
