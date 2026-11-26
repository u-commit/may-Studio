import { fireEvent, render, screen } from '@testing-library/react';
import Modal from '../Modal/Modal';
test('nên đóng khi nhấn Escape hoặc nhấn ngoài nội dung', () => {
  const close = jest.fn();
  render(<Modal title="Kiểm tra" onClose={close}><p>Nội dung</p></Modal>);
  const dialog = screen.getByRole('dialog', { name: 'Kiểm tra' });
  expect(dialog).toHaveAttribute('aria-modal', 'true');
  fireEvent.click(screen.getByText('Nội dung'));
  expect(close).not.toHaveBeenCalled();
  fireEvent(dialog, new Event('cancel'));
  fireEvent.click(dialog);
  expect(close).toHaveBeenCalledTimes(2);
});
