import { test, expect } from '@playwright/test';

test('nên mở thông tin của khách từ menu tài khoản trên điện thoại và máy tính', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    const user = { id: 'kh-1', role: 'user', fullName: 'Nguyễn Minh An', displayName: 'Minh An', email: 'an@shop.vn', phone: '0912345678' };
    localStorage.setItem('may-studio-session', JSON.stringify({ token: 'test-token', user }));
  });
  await page.goto('/checkout');
  await page.getByRole('button', { name: 'Tài khoản khách hàng' }).click();
  await page.getByRole('link', { name: 'Xem thông tin khách hàng' }).click();
  await expect(page).toHaveURL(/\/user$/);
  const main = page.getByRole('main');
  await expect(main.getByRole('textbox', { name: 'Họ tên', exact: true })).toHaveValue('Nguyễn Minh An');
  await expect(main.getByText('an***@shop.vn')).toBeVisible();
  await main.getByRole('button', { name: 'Hiện số điện thoại' }).click();
  await expect(main.getByText(/^(0912345678|\+84912345678)$/)).toBeVisible();
  await main.getByRole('button', { name: 'Ẩn số điện thoại' }).click();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(main.getByRole('heading', { name: 'Hồ sơ của tôi', exact: true })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath('profile-' + width + '.png') });
  }
});

test('nên mở trang chủ cũ khi khách chưa đăng nhập truy cập /user', async ({ page }) => {
  await page.goto('/user');
  await expect(page).toHaveURL(/\/$/);
  await page.getByText('Sign In', { exact: true }).click();
  await expect(page.getByRole('button', { name: 'Đăng nhập', exact: true })).toBeVisible();
  await expect(page.getByText('Ghi nhớ đăng nhập')).toBeVisible();
  await page.getByRole('button', { name: 'Chưa có tài khoản? Đăng ký' }).click();
  await expect(page.getByRole('button', { name: 'Tạo tài khoản' })).toBeVisible();
});

test('nên hiển thị biểu mẫu thanh toán ban đầu khi giỏ hàng có sản phẩm', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('may-studio-cart', JSON.stringify([{ id: 'v1', variantId: 'v1', productId: 'p1', quantity: 1, name: 'Áo' }]));
  });
  await page.goto('/checkout');
  await expect(page.getByRole('navigation', { name: 'Tiến trình mua hàng' })).toContainText('Thanh toán');
  for (const label of [/^Họ và tên đệm/, /^Tên \*/, /^Số điện thoại/, /^Địa chỉ đường/, /^Ghi chú đơn hàng/]) {
    await expect(page.getByRole('textbox', { name: label })).toBeVisible();
  }
  await expect(page.getByRole('button', { name: 'Đặt hàng' })).toBeVisible();
});
