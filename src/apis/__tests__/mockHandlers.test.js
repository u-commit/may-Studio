import { handle } from '../mock/mockHandlers';
import { readDb, saveDb } from '../mock/mockDb';
import {
  demo,
  address,
  mockCart,
  signIn,
} from '../../../tests/customer/fixtures';
import { SESSION_KEY } from '../../contexts/authContext';
import { CUSTOMER_STORAGE_KEY } from '../../utils/customerStore';
const start = () =>
  handle('register', { method: 'email', email: 'new@shop.vn' });
test('nên chặn khi chưa đăng nhập, trùng liên hệ hoặc thiếu dữ liệu', async () => {
  await expect(handle('getProfile')).rejects.toMatchObject({ status: 401 });
  await expect(
    handle('register', { method: 'email', email: demo.identifier })
  ).rejects.toMatchObject({ status: 409 });
  await expect(handle('login', {})).rejects.toMatchObject({ status: 400 });
  await expect(
    handle('login', { ...demo, password: 'incorrect' })
  ).rejects.toMatchObject({ status: 401 });
});
test('nên cho đặt lại mật khẩu bằng mã xác minh và từ chối mật khẩu cũ', async () => {
  const challenge = await handle('requestPasswordReset', {
    identifier: demo.identifier,
  });
  expect(challenge.debugOtp).toMatch(/^\d{6}$/);
  await expect(
    handle('resetPassword', {
      challengeId: challenge.challengeId,
      code: challenge.debugOtp,
      password: 'weak',
    })
  ).rejects.toMatchObject({ status: 400, details: { field: 'password' } });
  await handle('resetPassword', {
    challengeId: challenge.challengeId,
    code: challenge.debugOtp,
    password: 'MayMoi2026',
  });
  await expect(handle('login', { ...demo })).rejects.toMatchObject({
    status: 401,
  });
  await expect(
    handle('login', { identifier: demo.identifier, password: 'MayMoi2026' })
  ).resolves.toHaveProperty('accessToken');
});
test('nên từ chối khi OTP hết hạn, nhập sai năm lần hoặc gửi quá hạn mức', async () => {
  jest.useFakeTimers();
  const a = await start();
  jest.advanceTimersByTime(300001);
  await expect(handle('verifyOtp', { ...a, code: a.debugOtp })).rejects.toThrow(
    'hết hạn'
  );
  const b = await start();
  for (let n = 1; n <= 5; n++)
    await expect(
      handle('verifyOtp', { ...b, code: 'invalid' })
    ).rejects.toMatchObject({ status: n === 5 ? 429 : 400 });
  await expect(start()).rejects.toMatchObject({ status: 429 });
  await expect(
    handle('verifyOtp', { ...b, code: b.debugOtp })
  ).rejects.toMatchObject({ status: 429 });
  jest.advanceTimersByTime(300001);
  for (let i = 0; i < 3; i++) await start();
  await expect(start()).rejects.toMatchObject({ status: 429 });
});
test.each([
  ['phone', '0987654321', '+84987654321'],
  ['email', 'AN@Shop.VN', 'an@shop.vn'],
])(
  'nên tạo tài khoản duy nhất khi xác minh %s',
  async (method, input, canonical) => {
    const sent = await handle('register', { method, [method]: input });
    const grant = await handle('verifyOtp', { ...sent, code: sent.debugOtp });
    await expect(
      handle('verifyOtp', { ...sent, code: sent.debugOtp })
    ).rejects.toMatchObject({ status: 400 });
    const account = await handle('register', {
      ...grant,
      phone: '0987654321',
      password: demo.password,
      fullName: 'Ánh',
    });
    expect(account.customer[method]).toBe(canonical);
    expect(JSON.stringify(readDb())).not.toContain(demo.password);
    await expect(
      handle('login', { ...demo, identifier: input })
    ).resolves.toHaveProperty('accessToken');
    await expect(
      handle('register', { ...grant, password: demo.password, fullName: 'Ánh' })
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      handle('createOrder', {}, account.accessToken)
    ).rejects.toThrow(method === 'email' ? 'Không tìm thấy địa chỉ giao hàng.' : 'bổ sung');
    await expect(
      handle('changeEmail', { email: demo.identifier }, account.accessToken)
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      handle('changePhone', { phone: '0912345678' }, account.accessToken)
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      handle('deleteAddress', {}, account.accessToken, 'addr-home')
    ).rejects.toMatchObject({ status: 404 });
  }
);
test('nên giữ địa chỉ trên đơn khi sửa hoặc xóa địa chỉ sau checkout', async () => {
  const token = await signIn();
  const items = mockCart();
  const { address: added } = await handle(
    'createAddress',
    { ...address, isDefault: true },
    token
  );
  const result = await handle(
    'createOrder',
    { addressId: added.id, items },
    token
  );
  await handle('updateAddress', { streetAddress: 'Nơi khác' }, token, added.id);
  await handle('deleteAddress', {}, token, added.id);
  const list = await handle('listAddresses', {}, token);
  expect(
    list.items.filter((item) => item.isDefault).map((item) => item.id)
  ).toEqual(['addr-office']);
  expect(
    (await handle('listOrders', {}, token)).items[0].shippingAddressSnapshot
  ).toEqual(result.shippingAddressSnapshot);
  expect(result.shippingAddressSnapshot.fullAddress).toContain(
    address.streetAddress
  );
});
test('nên kiểm tra lại chủ sở hữu và kiểu ảnh khi cập nhật', async () => {
  const token = await signIn();
  await expect(
    handle('updateProfile', { fullName: '<b>' }, token)
  ).rejects.toMatchObject({ status: 400 });
  await expect(
    handle(
      'uploadAvatar',
      { avatar: new File(['x'], 'x.gif', { type: 'image/gif' }) },
      token
    )
  ).rejects.toThrow('JPG');
  const file = new File(['x'], 'x.png', { type: 'image/png' });
  await expect(
    handle('uploadAvatar', { avatar: file }, token)
  ).resolves.toEqual({ avatarUrl: expect.stringMatching(/^data:image\/png/) });
  await expect(
    handle('uploadAvatar', { avatar: null }, token)
  ).resolves.toEqual({ avatarUrl: null });
  const db = readDb();
  db.sessions[token].expires = 0;
  saveDb(db);
  await expect(handle('getProfile', {}, token)).rejects.toMatchObject({
    status: 401,
  });
});

function openStorefrontSession(token, user) {
  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ token, user: { role: 'user', ...user } })
  );
}

test('nên giữ đúng hồ sơ khi tài khoản cũ đổi email rồi đăng nhập lại', async () => {
  const original = {
    username: 'lan@shop.vn',
    email: 'lan@shop.vn',
    name: 'Trần Lan',
  };
  openStorefrontSession('legacy-A', original);
  expect(await handle('getProfile', {}, 'legacy-A')).toMatchObject({
    id: 'lan@shop.vn',
    fullName: 'Trần Lan',
    email: 'lan@shop.vn',
  });
  await handle(
    'updateProfile',
    { fullName: 'Trần Ngọc Lan', displayName: 'Ngọc Lan' },
    'legacy-A'
  );
  const sent = await handle(
    'changeEmail',
    { email: 'new-lan@shop.vn' },
    'legacy-A'
  );
  await handle(
    'verifyEmail',
    { challengeId: sent.challengeId, code: sent.debugOtp },
    'legacy-A'
  );
  const avatar = new File(['test'], 'anh.png', { type: 'image/png' });
  await handle('uploadAvatar', { avatar }, 'legacy-A');
  openStorefrontSession('legacy-B', {
    id: '42',
    email: 'khac@shop.vn',
    username: 'another',
    phoneNumber: '0987654321',
  });
  expect(await handle('getProfile', {}, 'legacy-B')).toMatchObject({
    id: '42',
    fullName: '',
    displayName: 'another',
    email: 'khac@shop.vn',
    phone: '+84987654321',
    avatarUrl: null,
  });
  await expect(
    handle('updateProfile', { fullName: 'Sai' }, 'legacy-A')
  ).rejects.toMatchObject({ status: 401 });
  await expect(
    handle('changeEmail', { email: 'NEW-LAN@shop.vn' }, 'legacy-B')
  ).rejects.toMatchObject({ status: 409 });
  openStorefrontSession('legacy-C', original);
  expect(await handle('getProfile', {}, 'legacy-C')).toMatchObject({
    fullName: 'Trần Ngọc Lan',
    displayName: 'Ngọc Lan',
    email: 'new-lan@shop.vn',
    avatarUrl: expect.stringMatching(/^data:image\/png/),
  });
  localStorage.setItem(
    CUSTOMER_STORAGE_KEY,
    JSON.stringify([
      {
        id: 'KH-login:lan@shop.vn',
        provisionalId: true,
        login: original.username,
        email: 'new-lan@shop.vn',
        active: false,
      },
    ])
  );
  await expect(handle('getProfile', {}, 'legacy-C')).rejects.toMatchObject({
    status: 403,
  });
  await expect(
    handle('login', { identifier: 'new-lan@shop.vn', password: 'anything' })
  ).rejects.toMatchObject({ status: 401 });
});

test('nên từ chối khi phiên mock hết hạn hoặc không thuộc tài khoản đang đăng nhập', async () => {
  const original = {
    id: 'demo',
    username: demo.identifier,
    email: demo.identifier,
  };
  const token = await signIn();
  openStorefrontSession(token, original);
  const db = readDb();
  db.sessions[token].expires = Date.now() - 1;
  saveDb(db);
  await expect(handle('getProfile', {}, token)).rejects.toMatchObject({
    status: 401,
  });
  openStorefrontSession('legacy-invalid', original);
  await expect(
    handle('getProfile', {}, 'legacy-invalid')
  ).rejects.toMatchObject({ status: 401 });
  openStorefrontSession('mock-customer-unknown', { ...original, id: 'other' });
  await expect(
    handle('getProfile', {}, 'mock-customer-unknown')
  ).rejects.toMatchObject({ status: 401 });
  expect(readDb().storefrontProfiles).toBeUndefined();
});

test('nên chặn đăng nhập và thao tác đang mở khi tài khoản bị quản trị viên đóng', async () => {
  const token = await signIn();
  localStorage.setItem(
    CUSTOMER_STORAGE_KEY,
    JSON.stringify([{ id: 'demo', email: demo.identifier, active: false }])
  );
  await expect(handle('login', demo)).rejects.toMatchObject({
    status: 403,
    code: 'ACCOUNT_CLOSED',
  });
  await expect(handle('getProfile', {}, token)).rejects.toMatchObject({
    status: 403,
    code: 'ACCOUNT_CLOSED',
  });
  await expect(
    handle('updateProfile', { fullName: 'Ngọc Ánh' }, token)
  ).rejects.toMatchObject({ status: 403 });
  expect(readDb().users[0].fullName).toBe('Nguyễn Minh An');
});
