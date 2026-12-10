import * as service from '../customerService';
import { customerContract } from '../../../tests/customer/profileContract';
import { demo, signIn } from '../../../tests/customer/fixtures';
import { AUTH_EXPIRED_EVENT, SESSION_KEY } from '../../contexts/authContext';
import { toast } from 'react-toastify';
import { handle } from '../mock/mockHandlers';
jest.mock('../mock/mockHandlers', () => ({
  handle: jest.fn(jest.requireActual('../mock/mockHandlers').handle),
}));
customerContract(service, async () => {
  const { accessToken, customer } = await service.login(demo);
  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ token: accessToken, user: customer })
  );
});
test('nên gọi handler đúng một lần khi lấy hồ sơ và báo hết phiên khi thiếu token', async () => {
  const token = await signIn();
  handle.mockClear();
  expect(await service.getProfile()).toHaveProperty('email', demo.identifier);
  expect(handle).toHaveBeenCalledTimes(1);
  expect(handle).toHaveBeenCalledWith(
    'getProfile',
    undefined,
    token,
    undefined
  );
  localStorage.removeItem(SESSION_KEY);
  const expired = jest.fn();
  window.addEventListener(AUTH_EXPIRED_EVENT, expired, { once: true });
  await expect(service.getProfile()).rejects.toMatchObject({ status: 401 });
  expect(expired).toHaveBeenCalledTimes(1);
});
test('nên chuẩn hóa lỗi HTTP và giữ kín OTP khi dùng API thật', async () => {
  global.__CUSTOMER_USE_MOCK__ = false;
  global.__CUSTOMER_API_URL__ = 'https://api.example.test/';
  const original = global.fetch;
  const info = jest.spyOn(toast, 'info');
  try {
    await signIn();
    global.fetch = jest
      .fn()
      .mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ challengeId: 'a' }),
      });
    await service.changeEmail('x@shop.vn');
    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.example.test/me/email/change',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'x@shop.vn' }),
      })
    );
    await service.uploadAvatar(null);
    expect(global.fetch.mock.lastCall[1].body.get('remove')).toBe('true');
    await service.uploadAvatar(new File(['x'], 'a.png', { type: 'image/png' }));
    expect(global.fetch.mock.lastCall[1].body.get('avatar').name).toBe('a.png');
    await service.getProfile();
    expect(global.fetch.mock.lastCall[1].headers.Authorization).toMatch(
      /^Bearer /
    );
    global.fetch.mockResolvedValueOnce({ ok: true, status: 204 });
    await expect(service.deleteAddress('a/b')).resolves.toEqual({});
    expect(global.fetch.mock.lastCall[0]).toMatch(/a%2Fb$/);
    await service.createOrder({ addressId: 'addr-home', items: [] });
    global.fetch.mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ error: { message: 'Email trùng.' } }),
    });
    await expect(service.changeEmail('x@shop.vn')).rejects.toMatchObject({
      status: 409,
      message: 'Email trùng.',
    });
    global.fetch.mockRejectedValue(new Error('Failed to fetch'));
    await expect(service.getProfile()).rejects.toMatchObject({ status: 0 });
    expect(info).not.toHaveBeenCalled();
  } finally {
    global.__CUSTOMER_USE_MOCK__ = true;
    global.__CUSTOMER_API_URL__ = '';
    global.fetch = original;
  }
});
test('nên nhận mã thử qua toast và phản hồi mock khi đăng ký', async () => {
  const info = jest.spyOn(toast, 'info');
  const sent = await service.register({ method: 'phone', phone: '0987654321' });
  expect(sent.debugOtp).toBe(info.mock.lastCall[0].slice(-6));
  const grant = await service.verifyOtp({
    challengeId: sent.challengeId,
    code: info.mock.lastCall[0].slice(-6),
  });
  const created = await service.register({
    ...grant,
    phone: '0987654321',
    fullName: 'Trần Mai',
    password: 'Mayshop1',
  });
  expect(created.customer.phone).toBe('+84987654321');
  await expect(
    service.login({ identifier: 'admin@gmail.com', password: '123456' })
  ).resolves.toHaveProperty('customer.role', 'admin');
});

test('nên cho quản trị viên xem các trường hồ sơ công khai khi nạp khách hàng mock', async () => {
  await signIn();
  await expect(service.listRegisteredProfilesForAdmin()).rejects.toMatchObject({
    status: 403,
  });
  const admin = await service.login({
    identifier: 'admin@gmail.com',
    password: '123456',
  });
  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ token: admin.accessToken, user: admin.customer })
  );
  await expect(service.listRegisteredProfilesForAdmin()).resolves.toEqual([
    {
      id: 'demo',
      fullName: 'Nguyễn Minh An',
      displayName: 'Minh An',
      email: demo.identifier,
      phone: '+84912345678',
      avatarUrl: null,
    },
  ]);
  localStorage.removeItem(SESSION_KEY);
  await expect(service.listRegisteredProfilesForAdmin()).rejects.toMatchObject({
    status: 401,
  });
});
