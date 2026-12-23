import { useCallback, useEffect, useState } from 'react';
import { getCachedProducts, getProduct } from '../apis/productsService.js';
import { normalizeProductList } from '../components/AdminPage/productAdapter.js';
import {
  applyProductChanges,
  PRODUCT_CHANGES_EVENT,
  PRODUCT_CHANGES_STORAGE_KEY,
} from '../utils/productStore.js';

const PRODUCT_PARAMS = { sortType: 0 };

/** Quản lý trạng thái và thao tác danh sách sản phẩm cho component. */
export default function useProducts() {
  const [products, setProducts] = useState(() => {
    const cached = getCachedProducts(PRODUCT_PARAMS);
    return applyProductChanges(cached ? normalizeProductList(cached.data) : []);
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stale, setStale] = useState(
    () => getCachedProducts(PRODUCT_PARAMS)?.stale ?? false
  );
  const [slow, setSlow] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setLoading(true);
    setError(null);
    setSlow(false);
    setAttempt((value) => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const slowTimer = setTimeout(() => {
      if (active) setSlow(true);
    }, 5000);
    getProduct(PRODUCT_PARAMS, {
      force: attempt > 0,
      signal: controller.signal,
    })
      .then((response) => {
        if (!active) return;
        const isStale = Boolean(response?.stale);
        const raw = isStale ? response.products : response;
        setProducts(applyProductChanges(normalizeProductList(raw)));
        setStale(isStale);
      })
      .catch((reason) => {
        if (active && reason?.code !== 'cancelled') setError(reason);
      })
      .finally(() => {
        if (active) {
          clearTimeout(slowTimer);
          setLoading(false);
          setSlow(false);
        }
      });
    /** Đồng bộ changes. */
    const syncChanges = () =>
      setProducts((current) => applyProductChanges(current));
    /** Xử lý storage. */
    const handleStorage = (event) => {
      if (event.key === PRODUCT_CHANGES_STORAGE_KEY || event.key === null)
        syncChanges();
    };
    window.addEventListener(PRODUCT_CHANGES_EVENT, syncChanges);
    window.addEventListener('storage', handleStorage);
    return () => {
      active = false;
      controller.abort();
      clearTimeout(slowTimer);
      window.removeEventListener(PRODUCT_CHANGES_EVENT, syncChanges);
      window.removeEventListener('storage', handleStorage);
    };
  }, [attempt]);

  return { products, setProducts, loading, error, stale, slow, retry };
}
