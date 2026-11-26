import { act, renderHook, waitFor } from '@testing-library/react';
import { useAddresses, useCheckout } from '../hooks/useAddresses';
import { address, mockCart, signIn } from '../../../../tests/customer/fixtures';
test('nên giữ đúng mặc định khi thêm, sửa, đặt mặc định và xóa', async () => {
  await signIn();
  const { result } = renderHook(useAddresses);
  expect(result.current.loading).toBe(true);
  await waitFor(() => expect(result.current.addresses).toHaveLength(2));
  let id;
  await act(async () => { id = (await result.current.save(address)).address.id; });
  await act(async () => result.current.save({ ...address, recipientName: 'Lan' }, id));
  expect(result.current.addresses.at(-1).recipientName).toBe('Lan');
  await act(async () => result.current.makeDefault(id));
  expect(result.current.addresses.filter(a => a.isDefault).map(a => a.id)).toEqual([id]);
  await act(async () => result.current.remove(id));
  expect(result.current.addresses.find(a => a.isDefault).id).toBe('addr-office');
}, 10000);
test('nên hiển thị lỗi khi chưa đăng nhập', async () => {
  const { result } = renderHook(useAddresses);
  await waitFor(() => expect(result.current.error).toBeTruthy());
});
test('nên gửi địa chỉ đã chọn và ghi chú khi xác nhận thanh toán', async () => {
  await signIn();
  mockCart();
  const { result } = renderHook(useCheckout);
  await waitFor(() => expect(result.current.address?.id).toBe('addr-home'));
  act(() => { result.current.setSelected('addr-office'); result.current.setNote('Giao giờ làm việc'); });
  await act(async () => result.current.submit({ preventDefault: jest.fn() }));
  expect(result.current.order.shippingAddressSnapshot.id).toBe('addr-office');
  expect(JSON.parse(localStorage.getItem('may-studio-orders'))[0].customer.note).toBe('Giao giờ làm việc');
});
