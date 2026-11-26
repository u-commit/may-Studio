import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ContactTab from '../ContactTab/ContactTab';
test('nên che liên hệ và mở xác minh khi chọn đổi email', async () => {
  render(<ContactTab model={{ profile: { email: 'demo@shop.vn', phone: '+84912345678' }, action: { clearError: jest.fn() } }} />);
  expect(screen.getByText('de***@shop.vn')).toBeVisible();
  expect(screen.getByText('*******78')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Đổi email' }));
  expect(screen.getByRole('dialog')).toBeVisible();
});
