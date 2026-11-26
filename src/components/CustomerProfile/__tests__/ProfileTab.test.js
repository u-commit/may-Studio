import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'react-toastify';
import ProfileTab from '../ProfileTab/ProfileTab';
import { useCustomerProfile } from '../hooks/useCustomerProfile';
import { signIn } from '../../../../tests/customer/fixtures';
function Connected() {
  const model = useCustomerProfile();
  return model.profile && <ProfileTab model={model} />;
}
test('nên khóa Lưu khi tên sai hoặc đang gửi và thông báo khi lưu xong', async () => {
  await signIn();
  const success = jest.spyOn(toast, 'success');
  render(<Connected />);
  const name = await screen.findByDisplayValue('Nguyễn Minh An');
  await userEvent.clear(name);
  expect(screen.getByText('Lưu hồ sơ')).toBeDisabled();
  await userEvent.type(name, 'Tên Mới');
  await userEvent.click(screen.getByText('Lưu hồ sơ'));
  expect(screen.getByText('Lưu hồ sơ')).toBeDisabled();
  await waitFor(() => expect(success).toHaveBeenCalledWith('Đã lưu hồ sơ.'));
});
test('nên xem trước ảnh cắt và cho thử lại khi tải ảnh lỗi', async () => {
  const upload = jest.fn().mockResolvedValueOnce(undefined).mockResolvedValue({ avatarUrl: 'photo.png' });
  URL.createObjectURL = jest.fn(() => 'blob:preview'); URL.revokeObjectURL = jest.fn();
  const RealImage = global.Image;
  global.Image = class { width = 400; height = 200; set src(_) { queueMicrotask(() => this.onload()); } };
  const drawImage = jest.fn();
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage });
  jest.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(cb => cb(new Blob(['pixels'], { type: 'image/png' })));
  try {
    render(<ProfileTab model={{ profile: { fullName: 'Lan' }, action: {}, avatar: upload }} />);
    const picker = screen.getByLabelText('Chọn ảnh');
    for (const [type, size, message] of [['image/gif', 1, 'JPG'], ['image/png', 1048577, '1 MB']]) {
      fireEvent.change(picker, { target: { files: [new File([new Uint8Array(size)], 'img', { type })] } });
      expect(screen.getByRole('alert')).toHaveTextContent(message);
    }
    fireEvent.change(picker, { target: { files: [new File(['pixels'], 'photo.png', { type: 'image/png' })] } });
    expect(screen.getByLabelText('Xem trước ảnh đã cắt')).toBeVisible();
    await waitFor(() => expect(screen.getByText('Lưu ảnh')).toBeEnabled());
    fireEvent.change(screen.getByLabelText('Vị trí cắt'), { target: { value: '75' } });
    await waitFor(() => expect(drawImage).toHaveBeenLastCalledWith(expect.anything(),150,0,200,200,0,0,320,320));
    await userEvent.click(screen.getByText('Lưu ảnh'));
    await userEvent.click(screen.getByText('Lưu ảnh'));
    expect(upload).toHaveBeenCalledTimes(2);
    expect(screen.queryByText('Lưu ảnh')).toBeNull();
  } finally { global.Image = RealImage; }
});
