import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AddressDeleteModal from '../AddressDeleteModal/AddressDeleteModal';
test('nên xóa khi xác nhận và bỏ qua khi hủy', async () => {
  const remove = jest.fn().mockResolvedValue({ deleted: true });
  const close = jest.fn();
  render(<AddressDeleteModal address={{ id: 'a' }} model={{ remove, action: {} }} onClose={close} />);
  await userEvent.click(screen.getByText('Hủy'));
  expect(remove).not.toHaveBeenCalled();
  await userEvent.click(screen.getByText('Xác nhận xóa'));
  expect(remove).toHaveBeenCalledWith('a');
  expect(close).toHaveBeenCalledTimes(2);
});
