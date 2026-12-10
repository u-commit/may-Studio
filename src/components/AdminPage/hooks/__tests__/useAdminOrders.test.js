import { act, renderHook } from '@testing-library/react';
import useAdminOrders from '../useAdminOrders';
import {
  ORDER_STORAGE_KEY,
  acceptOrderByShipper,
  startDelivery,
  completeDelivery,
} from '../../../../utils/orderStore';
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

test('admin xác nhận và nhận cập nhật giao hàng từ shipper qua sự kiện', () => {
  seedOrder();
  const onError = jest.fn();
  const { result } = renderHook(() => useAdminOrders({ onError }));
  act(() =>
    result.current.setConfirmation({ id: 'DH-1', status: 'confirmed' })
  );
  act(() => result.current.confirmAction());
  const actions = [
    () => {},
    () => acceptOrderByShipper('DH-1', { id: 'SP-0217', name: 'Nam' }),
    () => startDelivery('DH-1', 'SP-0217'),
    () =>
      completeDelivery('DH-1', 'SP-0217', {
        image: 'data:image/png;base64,aGVsbG8=',
      }),
  ];
  for (const [index, status] of [
    'confirmed',
    'assigned',
    'shipping',
    'done',
  ].entries()) {
    act(actions[index]);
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
