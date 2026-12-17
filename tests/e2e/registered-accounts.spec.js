import { test, expect } from '@playwright/test';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const email = 'linh.customer@example.test';
const newEmail = 'thao.customer@example.test';
const password = 'MayStudio123';
test.use({ viewport: { width: 1280, height: 900 } });

async function login(page, username, password) {
  await page.goto('/');
  await page.getByText('Sign In', { exact: true }).click();
  await page.locator('#email').fill(username);
  await page.locator('#password').fill(password);
  await button(page, 'Đăng nhập').click();
}

async function logout(page) {
  await page.goto('/');
  await button(page, 'Tài khoản khách hàng').click();
  await button(page, 'Đăng xuất').click();
  await expect(page.getByText('Sign In', { exact: true })).toBeVisible();
}

async function openProfileFromHome(page) {
  await expect(page).toHaveURL('/');
  await button(page, 'Tài khoản khách hàng').click();
  await page.getByRole('link', { name: 'Xem thông tin khách hàng' }).click();
  await expect(page).toHaveURL('/user');
}

async function readTrialCode(page) {
  const message = page.getByText(/(?:Mã OTP \(chỉ để thử\)|Mã thử nghiệm): \d{6}/).last();
  await expect(message).toBeVisible();
  return (await message.innerText()).match(/\d{6}/)[0];
}

test('khách đăng nhập từ trang tài khoản sẽ về trang chủ', async ({ page }) => {
  await login(page, 'demo@shop.vn', 'Demo1234');
  await expect(page).toHaveURL('/');
  await expect(button(page, 'Tài khoản khách hàng')).toBeVisible();
});

test('nên quản lý đúng tài khoản đăng ký khi khách sửa hồ sơ và admin đóng hoặc mở lại', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('/');
  await page.getByText('Sign In', { exact: true }).click();
  await button(page, 'Chưa có tài khoản? Đăng ký').click();
  await page.locator('#firstName').fill('Mai');
  await page.locator('#lastName').fill('Linh');
  await page.locator('#phone').fill('0901234567');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.locator('#cfmpassword').fill(password);
  await button(page, 'Tạo tài khoản').click();
  await page.locator('#code').fill(await readTrialCode(page));
  await button(page, 'Xác minh và tạo tài khoản').click();
  await expect(button(page, 'Đăng nhập')).toBeVisible();
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await button(page, 'Đăng nhập').click();
  await openProfileFromHome(page);

  const name = page.getByRole('textbox', { name: 'Họ tên', exact: true });
  await name.fill('Mai Thảo Linh');
  await button(page, 'Lưu hồ sơ').click();
  await expect(page.getByRole('heading', { name: 'Mai Thảo Linh', exact: true })).toBeVisible();
  await page.reload();
  await expect(name).toHaveValue('Mai Thảo Linh');
  await name.fill('Thay đổi tạm');
  await button(page, 'Hủy').click();
  await expect(name).toHaveValue('Mai Thảo Linh');

  await button(page, 'Đổi số điện thoại').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Số điện thoại mới').fill('0987654321');
  await button(dialog, 'Gửi mã').click();
  await expect(dialog.getByLabel('Mã xác minh')).toBeVisible();
  await dialog.getByLabel('Mã xác minh').fill(await readTrialCode(page));
  await button(dialog, 'Xác minh').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('*******21', { exact: true })).toBeVisible();
  await button(page, 'Đổi email').click();
  await dialog.getByLabel('Email mới').fill(newEmail);
  await button(dialog, 'Gửi mã').click();
  await expect(dialog.getByLabel('Mã xác minh')).toBeVisible();
  await dialog.getByLabel('Mã xác minh').fill(await readTrialCode(dialog));
  await button(dialog, 'Xác minh').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('th***@example.test', { exact: true })).toBeVisible();

  await logout(page);
  await login(page, 'admin@gmail.com', '123456');
  await expect(page).toHaveURL(/\/admin$/);
  await button(page, 'Khách hàng').click();
  await page.getByLabel('Tìm khách hàng').fill(newEmail);
  const row = page.getByRole('row').filter({ hasText: newEmail });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Mai Thảo Linh');
  await expect(row).toContainText('+84987654321');
  page.once('dialog', prompt => prompt.accept());
  await button(row, 'Đóng tài khoản').click();
  await expect(row).toContainText('Đã đóng');
  await logout(page);
  await login(page, newEmail, password);
  await expect(page.locator('form [role="alert"]')).toContainText(/đóng/i);
  await login(page, 'admin@gmail.com', '123456');
  await button(page, 'Khách hàng').click();
  await button(row, 'Mở lại').click();
  await expect(row).toContainText('Đang hoạt động');
  await logout(page);
  await login(page, '0987654321', password);
  await openProfileFromHome(page);
  await expect(name).toHaveValue('Mai Thảo Linh');
});
