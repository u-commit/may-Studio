import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext, SESSION_KEY } from '../../../contexts/authContext';
import CustomerProfile from '../CustomerProfile';

jest.mock('../../Header/Header', () => () => null);

function renderProfile(user) {
  const session = { token: 'legacy-login-token', user: { ...user, role: 'user' } };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return render(<MemoryRouter><AuthContext.Provider value={{ user: session.user, session }}><CustomerProfile /></AuthContext.Provider></MemoryRouter>);
}

test('nên hiển thị thông tin của phiên hiện tại và che liên hệ khi mở hồ sơ', async () => {
  renderProfile({ fullName: 'Nguyễn Minh An', displayName: 'An', email: 'an@shop.vn', phone: '0912345678', avatarUrl: '/avatar.png' });
  expect(screen.getByRole('heading', { name: 'Hồ sơ của tôi' })).toBeVisible();
  expect(await screen.findByDisplayValue('Nguyễn Minh An')).toBeVisible();
  expect(screen.getByRole('textbox', { name: 'Tên hiển thị' })).toHaveValue('An');
  expect(screen.getAllByAltText('Ảnh đại diện')[0]).toHaveAttribute('src', '/avatar.png');
  expect(screen.getByText('an***@shop.vn')).toBeVisible();
  expect(screen.getByText('*******78')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Hiện email' }));
  expect(screen.getByText('an@shop.vn')).toBeVisible();
  expect(screen.getByText('*******78')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Ẩn email' }));
  expect(screen.queryByText('an@shop.vn')).toBeNull();
});

test('nên hiện thông tin còn thiếu khi phiên đăng nhập chỉ chứa username là email', async () => {
  renderProfile({ username: 'mai@shop.vn' });
  expect(screen.getByText('ma***@shop.vn')).toBeVisible();
  expect(await screen.findByRole('textbox', { name: 'Họ tên' })).toHaveValue('');
  expect(screen.getByRole('textbox', { name: 'Tên hiển thị' })).toHaveValue('');
  expect(screen.getByRole('button', { name: 'Thêm số điện thoại' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Hiện số điện thoại' })).toBeNull();
});
