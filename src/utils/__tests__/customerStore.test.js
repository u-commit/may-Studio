import { act, renderHook, waitFor } from '@testing-library/react';
import * as customerService from '../../apis/customerService';
import useAdminCustomers from '../../components/AdminPage/hooks/useAdminCustomers';
import {
  addRegisteredCustomer, CUSTOMER_STORAGE_KEY, getRegisteredCustomers, isCustomerClosed,
  importMissingCustomers, setCustomerActive, subscribeCustomers,
} from '../customerStore';

const original = { id: 'u1', fullName: 'Nguyễn An', email: 'an@shop.vn', username: 'an@shop.vn' };

test('nên giữ một ID và trạng thái đã đóng khi khách cập nhật hồ sơ', () => {
  addRegisteredCustomer(original);
  setCustomerActive('u1', false);
  const edited = { ...original, fullName: 'Trần An', email: 'an.moi@shop.vn', displayName: 'An', active: true };
  addRegisteredCustomer(edited, original);
  expect(getRegisteredCustomers()).toEqual([expect.objectContaining({
    id: 'u1', email: 'an.moi@shop.vn', name: 'Trần An', displayName: 'An', active: false,
  })]);
  expect(isCustomerClosed(original)).toBe(true);
  expect(isCustomerClosed(edited)).toBe(true);
  setCustomerActive('u1', true);
  expect(isCustomerClosed(edited)).toBe(false);
});

test('nên đồng bộ ảnh đại diện lên danh sách admin và cho phép xóa ảnh', () => {
  addRegisteredCustomer(original);
  addRegisteredCustomer({ ...original, avatarUrl: 'data:image/png;base64,abc' }, original);
  expect(getRegisteredCustomers()[0].avatarUrl).toBe('data:image/png;base64,abc');
  addRegisteredCustomer({ ...original, avatarUrl: null }, { ...original, avatarUrl: 'data:image/png;base64,abc' });
  expect(getRegisteredCustomers()[0].avatarUrl).toBeNull();
});

test('nên đồng bộ ảnh từ danh sách hồ sơ admin mà vẫn giữ trạng thái tài khoản', () => {
  addRegisteredCustomer(original);
  setCustomerActive('u1', false);
  importMissingCustomers([{ ...original, avatarUrl: 'data:image/png;base64,abc' }]);
  expect(getRegisteredCustomers()[0]).toMatchObject({ avatarUrl: 'data:image/png;base64,abc', active: false });
});

test('nên lưu và tìm tài khoản chỉ có số điện thoại khi định dạng thay đổi', () => {
  addRegisteredCustomer({ phone: '0987654321' });
  const [entry] = getRegisteredCustomers();
  setCustomerActive(entry.id, false);
  addRegisteredCustomer({ phone: '+84987654321', fullName: 'Minh' });
  expect(getRegisteredCustomers()).toEqual([expect.objectContaining({
    name: 'Minh', id: entry.id, email: '', phone: '+84987654321', active: false,
  })]);
  expect(isCustomerClosed({ phone: '0987654321' })).toBe(true);
});

test('nên nhận diện bản ghi cũ không có ID từ máy chủ khi đăng nhập lần sau', () => {
  localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify([
    { id: 'KH-1660000000000', email: 'AN@shop.vn', name: 'an', active: false },
  ]));
  expect(isCustomerClosed(original)).toBe(true);
  addRegisteredCustomer(original);
  expect(getRegisteredCustomers()).toEqual([expect.objectContaining({ id: 'u1', active: false })]);
});

test('nên duy trì định danh đăng nhập gốc khi khách không có ID và đổi email', () => {
  const account = { email: 'before@shop.vn' };
  addRegisteredCustomer(account);
  const [previous] = getRegisteredCustomers();
  const edited = { email: 'after@shop.vn', username: account.email };
  addRegisteredCustomer(edited, account);
  setCustomerActive(previous.id, false);
  expect(getRegisteredCustomers()).toHaveLength(1);
  expect(isCustomerClosed(edited)).toBe(true);
  expect(isCustomerClosed(account)).toBe(true);
  expect(isCustomerClosed({ email: 'after@shop.vn' })).toBe(false);
});

test('nên giữ hai tài khoản riêng khi ID khác nhau nhưng email trùng', () => {
  addRegisteredCustomer(original);
  setCustomerActive('u1', false);
  const another = { ...original, id: 'u2' };
  expect(isCustomerClosed(another)).toBe(false);
  addRegisteredCustomer(another);
  expect(getRegisteredCustomers()).toHaveLength(2);
});

test('nên bỏ qua bản ghi không hợp lệ hoặc quản trị viên khi nhận dữ liệu', () => {
  expect(addRegisteredCustomer({})).toBe(false);
  expect(addRegisteredCustomer({ ...original, role: 'admin' })).toBe(false);
  expect(getRegisteredCustomers()).toEqual([]);
});

test('nên phản ánh trạng thái mới khi đóng, mở hoặc nhận thay đổi từ tab khác', () => {
  const { result, unmount } = renderHook(useAdminCustomers);
  act(() => { addRegisteredCustomer(original); });
  expect(result.current.customers[0].active).toBe(true);
  const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
  act(() => result.current.toggleCustomer('u1'));
  expect(result.current.customers[0].active).toBe(true);
  confirm.mockReturnValue(true);
  act(() => result.current.toggleCustomer('u1'));
  expect(result.current.customers[0].active).toBe(false);
  act(() => result.current.toggleCustomer('u1'));
  expect(result.current.customers[0].active).toBe(true);
  act(() => {
    localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify([{ ...original, name: 'Tên mới', active: false }]));
    window.dispatchEvent(new StorageEvent('storage', { key: CUSTOMER_STORAGE_KEY }));
  });
  expect(result.current.customers[0].name).toBe('Tên mới');
  unmount();
  expect(renderHook(useAdminCustomers).result.current.customers[0].active).toBe(false);
});

test('nên ngừng nhận sự kiện khi hủy đăng ký theo dõi', () => {
  const listener = jest.fn();
  const stop = subscribeCustomers(listener);
  window.dispatchEvent(new StorageEvent('storage', { key: 'other-key' }));
  expect(listener).not.toHaveBeenCalled();
  addRegisteredCustomer(original);
  expect(listener).toHaveBeenCalledTimes(1);
  stop();
  setCustomerActive('u1', false);
  expect(listener).toHaveBeenCalledTimes(1);
});

test('nên nhập các đăng ký cũ một lần khi admin mở trang và giữ tài khoản đã đóng', async () => {
  addRegisteredCustomer({ ...original, email: 'email-moi@shop.vn' });
  setCustomerActive(original.id, false);
  const contacts = [
    original, { id: 'from-mock', email: 'minh@shop.vn', fullName: 'Minh', passwordHash: 'PRIVATE' },
    { id: 'phone-only', fullName: 'Lan', phone: '0987654321' },
  ];
  jest.spyOn(customerService, 'listRegisteredProfilesForAdmin').mockResolvedValue(contacts);
  const listener = jest.fn();
  const stop = subscribeCustomers(listener);
  const hook = renderHook(useAdminCustomers);
  await waitFor(() => expect(hook.result.current.customers).toHaveLength(3));
  expect(hook.result.current.customers[0]).toMatchObject({ active: false, email: 'email-moi@shop.vn' });
  expect(hook.result.current.customers[1]).toMatchObject({ id: 'from-mock', active: true });
  expect(localStorage.getItem(CUSTOMER_STORAGE_KEY)).not.toContain('PRIVATE');
  expect(listener).toHaveBeenCalledTimes(1);
  hook.unmount();
  renderHook(useAdminCustomers);
  await act(async () => {});
  expect(listener).toHaveBeenCalledTimes(1);
  stop();
});
