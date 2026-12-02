import { act, renderHook } from '@testing-library/react';
import useCartItems from '../useCartItems';
import useOrders from '../useOrders';
import { CART_EVENT, CART_STORAGE_KEY } from '../../utils/cartStore';
import { ORDER_EVENT, ORDER_STORAGE_KEY } from '../../utils/orderStore';

test('giỏ hàng cập nhật cùng tab và khác tab, không đọc storage khi chỉ render lại', () => {
  const initial = [{ id: 'v1', price: 250000, quantity: 2 }];
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(initial));
  const read = jest.spyOn(Storage.prototype, 'getItem');
  const { result, rerender } = renderHook(useCartItems);
  expect(result.current).toMatchObject({
    items: initial,
    count: 2,
    total: 500000,
  });
  const reads = read.mock.calls.length;
  rerender();
  expect(read).toHaveBeenCalledTimes(reads);

  act(() =>
    window.dispatchEvent(
      new CustomEvent(CART_EVENT, {
        detail: [{ id: 'v1', price: 250000, quantity: 1 }],
      })
    )
  );
  expect(result.current).toMatchObject({ count: 1, total: 250000 });

  localStorage.setItem(CART_STORAGE_KEY, '[]');
  act(() =>
    window.dispatchEvent(new StorageEvent('storage', { key: 'unrelated' }))
  );
  expect(result.current.count).toBe(1);
  act(() =>
    window.dispatchEvent(new StorageEvent('storage', { key: CART_STORAGE_KEY }))
  );
  expect(result.current).toMatchObject({ items: [], count: 0, total: 0 });
});

test('các màn hình đơn hàng cập nhật đồng thời và bỏ listener khi unmount', () => {
  const first = renderHook(useOrders);
  const second = renderHook(useOrders);
  const orders = [{ id: 'DH-1', status: 'confirmed', total: 500000 }];
  localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(orders));
  act(() => window.dispatchEvent(new CustomEvent(ORDER_EVENT)));
  expect(first.result.current.orders).toEqual(orders);
  expect(second.result.current.orders).toEqual(orders);

  const remove = jest.spyOn(window, 'removeEventListener');
  first.unmount();
  expect(remove).toHaveBeenCalledWith(ORDER_EVENT, expect.any(Function));
  expect(remove).toHaveBeenCalledWith('storage', expect.any(Function));

  localStorage.removeItem(ORDER_STORAGE_KEY);
  act(() => window.dispatchEvent(new StorageEvent('storage', { key: null })));
  expect(second.result.current.orders).toEqual([]);
});
