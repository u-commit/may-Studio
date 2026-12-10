import { expect, test } from '@playwright/test';

const product = { id: 'ao-may', name: 'Áo Mây', images: [], status: 'active' };

test('mở từ cửa hàng rồi tải lại vẫn thấy chi tiết trong lúc cập nhật danh mục', async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.addInitScript((item) => {
    if (!localStorage.getItem('may-studio-product-cache')) {
      localStorage.setItem('may-studio-product-cache', JSON.stringify({
        '{"sortType":0}': { data: [item], savedAt: Date.now() },
      }));
    }
  }, product);
  await page.goto('/shop');
  const card = page.getByRole('article').filter({ hasText: product.name });
  const quickView = card.getByRole('link', { name: 'Xem nhanh Áo Mây' });
  await quickView.focus();
  await quickView.click();
  await expect(page).toHaveURL(/\/product\/ao-may$/);
  const heading = page.getByRole('heading', { name: product.name, exact: true });
  await expect(heading).toBeVisible();

  await page.evaluate(() => {
    const cache = JSON.parse(localStorage.getItem('may-studio-product-cache'));
    cache['{"sortType":0}'].savedAt = 0;
    localStorage.setItem('may-studio-product-cache', JSON.stringify(cache));
  });
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  await page.route('**/api/v1/product?**', async (route) => {
    await gate;
    await route.fulfill({ json: [{ ...product, name: 'Áo Mây mới' }] });
  });
  try {
    await Promise.all([
      page.waitForRequest('**/api/v1/product?**'),
      page.reload({ waitUntil: 'domcontentloaded' }),
    ]);
    await expect(heading).toBeVisible();
    await expect(page.getByText(/đang hiển thị dữ liệu đã lưu|đang cập nhật thông tin sản phẩm/i)).toHaveCount(0);
  } finally {
    release();
  }
  await expect(page.getByRole('heading', { name: 'Áo Mây mới', exact: true })).toBeVisible();
});

test('mở trực tiếp sản phẩm tạo tại máy khi API lỗi', async ({ page }) => {
  await page.addInitScript((item) => {
    localStorage.setItem('may-studio-product-changes', JSON.stringify({ added: [item] }));
  }, product);
  await page.route('**/api/v1/product?**', (route) => route.fulfill({ status: 500, json: {} }));
  await page.goto('/product/ao-may');
  await expect(page.getByRole('heading', { name: product.name, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tải lại' })).toHaveCount(0);
});
