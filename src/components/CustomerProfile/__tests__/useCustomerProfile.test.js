import { renderHook, waitFor, act } from '@testing-library/react';
import { useCustomerProfile } from '../hooks/useCustomerProfile';
import { signIn } from '../../../../tests/customer/fixtures';
import * as api from '../../../apis/customerService';
import { toast } from 'react-toastify';
test('nên tải và lưu tên một lần khi nhấn Lưu hai lần', async () => {
  await signIn();
  const save = jest.spyOn(api, 'updateProfile');
  const { result } = renderHook(useCustomerProfile);
  expect(result.current.loading).toBe(true);
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(async () => Promise.all([result.current.save({ fullName: 'Lan' }), result.current.save({ fullName: 'Lan' })]));
  expect(save).toHaveBeenCalledTimes(1);
  expect(result.current.profile.fullName).toBe('Lan');
});
test.each([['phone', '0987654321', '+84987654321'], ['email', 'X@shop.vn', 'x@shop.vn']])('nên cập nhật %s khi mã đúng sau một lần nhập sai', async (method, value, normalized) => {
  await signIn();
  const info = jest.spyOn(toast, 'info');
  const { result } = renderHook(useCustomerProfile);
  await waitFor(() => expect(result.current.profile).toBeTruthy());
  let challenge;
  await act(async () => { challenge = await result.current.send(method, value); });
  await act(async () => result.current.verify(method, { ...challenge, code: 'bad' }));
  expect(result.current.action.error).toBeTruthy();
  const code = info.mock.lastCall[0].slice(-6);
  await act(async () => result.current.verify(method, { ...challenge, code }));
  expect(result.current.profile[method]).toBe(normalized);
});
test('nên giữ lỗi và tải lại khi phiên được khôi phục', async () => {
  const { result } = renderHook(useCustomerProfile);
  await waitFor(() => expect(result.current.error).toBeTruthy());
  await signIn();
  act(() => result.current.retry());
  await waitFor(() => expect(result.current.profile).toBeTruthy());
});
test('nên cập nhật rồi xóa ảnh trong state khi lưu thành công', async () => {
  await signIn();
  const { result } = renderHook(useCustomerProfile);
  await waitFor(() => expect(result.current.profile).toBeTruthy());
  await act(async () => result.current.avatar(new File(['x'], 'a.png', { type: 'image/png' })));
  expect(result.current.profile.avatarUrl).toMatch(/^data:image\/png/);
  await act(async () => result.current.avatar(null));
  expect(result.current.profile.avatarUrl).toBeNull();
});
