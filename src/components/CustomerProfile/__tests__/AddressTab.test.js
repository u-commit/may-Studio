import { render, screen } from '@testing-library/react';
import AddressTab from '../AddressTab/AddressTab';
import { signIn } from '../../../../tests/customer/fixtures';
import { readDb, saveDb } from '../../../apis/mock/mockDb';
test.each([0, 2])('nên hiển thị trạng thái phù hợp khi có %i địa chỉ', async count => {
  await signIn();
  const db = readDb(); db.addresses = db.addresses.slice(0, count); saveDb(db);
  render(<AddressTab />);
  if (count) { expect(await screen.findAllByRole('article')).toHaveLength(count); expect(screen.getByText('Mặc định')).toBeVisible(); }
  else expect(await screen.findByText('Bạn chưa có địa chỉ giao hàng.')).toBeVisible();
});
