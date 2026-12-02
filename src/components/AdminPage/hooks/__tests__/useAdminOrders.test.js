import { act, renderHook } from '@testing-library/react';
import useAdminOrders from '../useAdminOrders';
import { ORDER_STORAGE_KEY } from '../../../../utils/orderStore';
import { PRODUCT_VARIANTS_STORAGE_KEY } from '../../../../apis/productVariantsService';

function seedOrder() {
  localStorage.setItem(
    ORDER_STORAGE_KEY,
    JSON.stringify([
      {
        id: 'DH-1',
        status: 'pending',
        total: 500000,
        items: [{ variantId: 'v1', quantity: 2 }],
      },
    ])
  );
  localStorage.setItem(
    PRODUCT_VARIANTS_STORAGE_KEY,
    JSON.stringify([{ id: 'v1', stock: 3 }])
  );
}

test('xác nhận, giao và hoàn tất cập nhật chi tiết và bộ lọc', () => {
  seedOrder();
  const onError = jest.fn();
  const { result } = renderHook(() => useAdminOrders({ onError }));
  for (const status of ['confirmed', 'shipping', 'done']) {
    act(() => result.current.setConfirmation({ id: 'DH-1', status }));
    expect(result.current.confirmationOrder.status).not.toBe(status);
    act(() => result.current.confirmAction());
    expect(result.current.selected.status).toBe(status);
    expect(result.current.confirmation).toBeNull();
    act(() => result.current.setFilter(status));
    expect(result.current.visibleOrders).toHaveLength(1);
    act(() => result.current.setFilter('pending'));
    expect(result.current.visibleOrders).toHaveLength(0);
  }
  expect(onError).not.toHaveBeenCalled();
});

test('hủy đơn hoàn kho một lần, lỗi giữ hộp xác nhận để thử lại', () => {
  seedOrder();
  const onError = jest.fn();
  const { result } = renderHook(() => useAdminOrders({ onError }));
  act(() =>
    result.current.setConfirmation({ id: 'DH-1', status: 'cancelled' })
  );
  expect(result.current.cancelling).toBe(true);
  act(() => result.current.confirmAction());
  expect(result.current.selected.status).toBe('cancelled');
  expect(
    JSON.parse(localStorage.getItem(PRODUCT_VARIANTS_STORAGE_KEY))[0].stock
  ).toBe(5);

  act(() =>
    result.current.setConfirmation({ id: 'DH-1', status: 'cancelled' })
  );
  act(() => result.current.confirmAction());
  expect(
    JSON.parse(localStorage.getItem(PRODUCT_VARIANTS_STORAGE_KEY))[0].stock
  ).toBe(5);
  expect(onError).toHaveBeenCalledTimes(1);
  expect(result.current.confirmation).toEqual({
    id: 'DH-1',
    status: 'cancelled',
  });
});

test('admin xác nhận nhận tiền được lưu riêng với trạng thái giao hàng', () => {
  seedOrder();
  const orders = JSON.parse(localStorage.getItem(ORDER_STORAGE_KEY));
  localStorage.setItem(
    ORDER_STORAGE_KEY,
    JSON.stringify([
      { ...orders[0], paymentMethod: 'sepay', paymentStatus: 'pending' },
    ])
  );
  const onError = jest.fn();
  const { result } = renderHook(() => useAdminOrders({ onError }));
  act(() =>
    result.current.setConfirmation({
      id: 'DH-1',
      status: 'confirmed',
      paymentReceived: true,
    })
  );
  expect(result.current.confirmingPayment).toBe(true);
  act(() => result.current.confirmAction());
  expect(result.current.selected).toMatchObject({
    status: 'confirmed',
    paymentStatus: 'paid',
  });
  expect(onError).not.toHaveBeenCalled();
});
