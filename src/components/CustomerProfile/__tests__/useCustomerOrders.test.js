import { act, renderHook } from '@testing-library/react';
import useCustomerOrders from '../hooks/useCustomerOrders';
import { ORDER_STORAGE_KEY, updateOrderStatus } from '@/utils/orderStore';

test('tài khoản khách chỉ hiển thị đơn của mình và cập nhật thanh toán khi admin xác nhận', () => {
  localStorage.setItem(
    ORDER_STORAGE_KEY,
    JSON.stringify([
      {
        id: 'DH-OWN',
        customer: { userId: 'buyer' },
        status: 'pending',
        paymentMethod: 'sepay',
        paymentStatus: 'pending',
      },
      {
        id: 'DH-OTHER',
        customer: { userId: 'other' },
        status: 'pending',
        paymentMethod: 'sepay',
        paymentStatus: 'pending',
      },
    ])
  );
  const { result } = renderHook(() =>
    useCustomerOrders({ user: { id: 'buyer' } })
  );
  expect(result.current.orders.map((order) => order.id)).toEqual(['DH-OWN']);
  act(() =>
    updateOrderStatus('DH-OWN', 'confirmed', { paymentReceived: true })
  );
  expect(result.current.orders[0]).toMatchObject({
    status: 'confirmed',
    paymentStatus: 'paid',
  });
});

test('không hiển thị đơn khách vãng lai khi thiếu tài khoản và đổi tài khoản thì đổi danh sách', () => {
  localStorage.setItem(
    ORDER_STORAGE_KEY,
    JSON.stringify([
      { id: 'guest', customer: { userId: null } },
      { id: 'own', customer: { userId: 'buyer' } },
    ])
  );
  const { result, rerender } = renderHook(
    ({ user }) => useCustomerOrders({ user }),
    { initialProps: { user: {} } }
  );
  expect(result.current.orders).toEqual([]);
  rerender({ user: { id: 'buyer' } });
  expect(result.current.orders.map((order) => order.id)).toEqual(['own']);
});
