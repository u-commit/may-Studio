import { test, expect } from '@playwright/test';
import { SEPAY_RECEIVER } from '../../src/config/sepay.js';

async function seed(page) {
  await page.addInitScript(() => {
    if (localStorage.getItem('sepay-e2e-seeded')) return;
    localStorage.setItem('sepay-e2e-seeded', 'true');
    localStorage.setItem(
      'may-studio-session',
      JSON.stringify({
        token: 'sepay-buyer-test',
        user: {
          id: 'sepay-buyer',
          role: 'user',
          fullName: 'Khách Thử',
          email: 'sepay@example.test',
          phone: '0912345678',
        },
      })
    );
    const product = {
      id: 'sepay-product',
      name: 'Áo thanh toán QR',
      category: 'Áo',
      status: 'active',
      images: [],
    };
    localStorage.setItem(
      'may-studio-product-cache',
      JSON.stringify({
        '{"sortType":0}': { data: [product], savedAt: Date.now() },
      })
    );
    localStorage.setItem(
      'may-studio-product-variants',
      JSON.stringify([
        {
          id: 'sepay-variant',
          productId: product.id,
          color: 'Đen',
          size: 'M',
          isActive: true,
          price: 250000,
          stock: 5,
        },
      ])
    );
    localStorage.setItem(
      'may-studio-cart',
      JSON.stringify([
        {
          id: 'sepay-variant',
          variantId: 'sepay-variant',
          productId: product.id,
          name: product.name,
          color: 'Đen',
          size: 'M',
          price: 250000,
          quantity: 2,
          stock: 5,
        },
      ])
    );
    localStorage.setItem('may-studio-orders', '[]');
  });
}

async function mockQr(page) {
  // Chặn yêu cầu ảnh trong kiểm thử: không gọi dịch vụ QR với thông tin nhận tiền.
  await page.route('https://vietqr.app/**', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><rect width="220" height="220" fill="white"/><text x="110" y="100" text-anchor="middle" font-size="18">Ảnh QR giả lập</text><text x="110" y="130" text-anchor="middle" font-size="12">Chỉ dùng kiểm thử UI</text></svg>',
    })
  );
}

async function submitSepay(page) {
  const main = page.getByRole('main');
  await main.getByRole('radio', { name: /Chuyển khoản qua SePay/ }).check();
  await main.getByLabel('Họ và tên đệm').fill('Khách');
  await main.getByLabel('Tên *', { exact: true }).fill('Thử');
  await main.getByLabel('Địa chỉ đường').fill('12 Đường thử nghiệm');
  await main.getByLabel('Tỉnh / Thành phố').fill('TP. Hồ Chí Minh');
  await main.getByLabel('Quận / Huyện').fill('Quận 1');
  await main.getByLabel('Email *').fill('sepay@example.test');
  await main.getByLabel('Số điện thoại').fill('0912345678');
  await main.getByRole('button', { name: 'ĐẶT ĐƠN CHỜ THANH TOÁN' }).click();
  await expect(
    main.getByRole('heading', { name: 'Đơn hàng chờ thanh toán' })
  ).toBeVisible();
  return page.evaluate(
    () => JSON.parse(localStorage.getItem('may-studio-orders'))[0]
  );
}

async function openAdmin(page) {
  const buyerSession = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('may-studio-session'))
  );
  await page.evaluate(() =>
    localStorage.setItem(
      'may-studio-session',
      JSON.stringify({
        token: 'sepay-admin-test',
        user: { id: 'admin', role: 'admin', email: 'admin@gmail.com' },
      })
    )
  );
  const admin = await page.context().newPage();
  await admin.goto('/admin');
  await admin.getByRole('button', { name: 'Đơn hàng', exact: true }).click();
  return { admin, buyerSession };
}

for (const width of [390, 1440]) {
  test(`QR ở bước Trạng thái đơn, admin xác nhận và khách thấy thanh toán thành công (${width}px)`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await seed(page);
    await mockQr(page);
    await page.goto('/checkout');
    const main = page.getByRole('main');
    await main.getByRole('radio', { name: /Chuyển khoản qua SePay/ }).check();
    await expect(
      main.getByRole('img', { name: 'Mã QR thanh toán SePay' })
    ).toHaveCount(0);
    await expect(
      main.getByText(/Mã QR và thông tin chuyển khoản sẽ hiển thị/)
    ).toHaveCount(0);
    await main.getByRole('radio', { name: /Thanh toán khi nhận hàng/ }).check();
    await main.getByRole('radio', { name: /Chuyển khoản qua SePay/ }).check();
    expect(
      await page.evaluate(() =>
        JSON.parse(localStorage.getItem('may-studio-orders'))
      )
    ).toEqual([]);
    const order = await submitSepay(page);
    expect(order).toMatchObject({
      status: 'pending',
      paymentMethod: 'sepay',
      paymentStatus: 'pending',
      total: 500000,
      customer: { userId: 'sepay-buyer' },
    });
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect(
      page
        .getByRole('navigation', { name: 'Tiến trình mua hàng' })
        .locator('[aria-current="step"]')
    ).toContainText('Trạng thái đơn');
    const details = main.getByRole('region', {
      name: 'Thông tin chuyển khoản SePay',
    });
    const qr = details.getByRole('img', { name: 'Mã QR thanh toán SePay' });
    await expect(qr).toBeVisible();
    for (const text of [
      SEPAY_RECEIVER.bankName,
      SEPAY_RECEIVER.accountName,
      SEPAY_RECEIVER.accountNumber,
      '500.000 ₫',
      order.id,
    ])
      await expect(details).toContainText(text);
    const url = new URL(await qr.getAttribute('src'));
    expect(url.searchParams.get('bank')).toBe(SEPAY_RECEIVER.bank);
    expect(url.searchParams.get('acc')).toBe(SEPAY_RECEIVER.accountNumber);
    expect(url.searchParams.get('holder')).toBe(SEPAY_RECEIVER.accountName);
    expect(url.searchParams.get('template')).toBe('qronly');
    expect(url.searchParams.get('amount')).toBe('500000');
    expect(url.searchParams.get('des')).toBe(order.id);
    await page.reload();
    await expect(
      main.getByRole('heading', { name: 'Đơn hàng chờ thanh toán' })
    ).toBeVisible();
    await expect(qr).toBeVisible();
    await page.goto(page.url() + '&paymentStatus=paid');
    await expect(main.getByRole('heading', { name: 'Đơn hàng chờ thanh toán' })).toBeVisible();
    await expect(qr).toBeVisible();
    await expect.poll(() => qr.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(
      main.getByRole('heading', { name: 'Thanh toán thành công', exact: true })
    ).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`sepay-pending-${width}.png`),
      fullPage: true,
    });

    const { admin, buyerSession } = await openAdmin(page);
    const card = admin.getByRole('article').filter({ hasText: order.id });
    await card
      .getByRole('button', { name: 'Xác nhận đã nhận tiền', exact: true })
      .click();
    const dialog = admin.getByRole('alertdialog', {
      name: 'Xác nhận đã nhận tiền',
    });
    await expect(dialog).toContainText('500.000 ₫');
    await expect(dialog).toContainText(order.id);
    await dialog.getByRole('button', { name: 'Quay lại', exact: true }).click();
    await expect(
      main.getByRole('heading', { name: 'Đơn hàng chờ thanh toán' })
    ).toBeVisible();
    await card
      .getByRole('button', { name: 'Xác nhận đã nhận tiền', exact: true })
      .click();
    await dialog
      .getByRole('button', { name: 'Đã kiểm tra và nhận đủ tiền' })
      .click();
    await expect(
      main.getByRole('heading', { name: 'Thanh toán thành công', exact: true })
    ).toBeVisible();
    await expect(
      main.getByRole('img', { name: 'Mã QR thanh toán SePay' })
    ).toHaveCount(0);
    expect(
      await page.evaluate(
        () => JSON.parse(localStorage.getItem('may-studio-orders'))[0]
      )
    ).toMatchObject({
      id: order.id,
      status: 'confirmed',
      paymentStatus: 'paid',
      paymentConfirmationMethod: 'manual',
    });
    expect(
      await page.evaluate(
        () =>
          JSON.parse(localStorage.getItem('may-studio-product-variants'))[0]
            .stock
      )
    ).toBe(3);
    await page.reload();
    await expect(
      main.getByRole('heading', { name: 'Thanh toán thành công', exact: true })
    ).toBeVisible();

    await admin.evaluate(
      (session) =>
        localStorage.setItem('may-studio-session', JSON.stringify(session)),
      buyerSession
    );
    await admin.close();
    await page.goto('/user');
    await page.getByRole('button', { name: 'Đơn hàng', exact: true }).click();
    const customerOrder = page
      .getByRole('article')
      .filter({ hasText: order.id });
    await expect(customerOrder).toContainText('✓ Thanh toán thành công');
    await customerOrder
      .getByRole('link', { name: 'Xem xác nhận thanh toán' })
      .click();
    await expect(
      main.getByRole('heading', { name: 'Thanh toán thành công', exact: true })
    ).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath(`sepay-paid-${width}.png`),
      fullPage: true,
    });
    await main
      .getByRole('button', { name: 'Tiếp tục mua sắm', exact: true })
      .click();
    await expect(page).toHaveURL(/\/shop$/);
  });
}

test('QR lỗi tải vẫn hiện thông tin nhận tiền và có thể tải lại', async ({
  page,
}) => {
  await seed(page);
  await page.route('https://vietqr.app/**', (route) => route.abort());
  await page.goto('/checkout');
  await submitSepay(page);
  const details = page.getByRole('region', {
    name: 'Thông tin chuyển khoản SePay',
  });
  await expect(details.getByRole('status')).toContainText(
    'Không tải được mã QR.'
  );
  await expect(details).toContainText(SEPAY_RECEIVER.accountNumber);
  await page.unroute('https://vietqr.app/**');
  await mockQr(page);
  await details.getByRole('button', { name: 'Tải lại mã QR' }).click();
  await expect(
    details.getByRole('img', { name: 'Mã QR thanh toán SePay' })
  ).toBeVisible();
  await expect(details.getByRole('status')).toHaveCount(0);
});

test('đơn đã hủy không hiển thị QR hoặc thanh toán thành công', async ({
  page,
}) => {
  await seed(page);
  await mockQr(page);
  await page.goto('/checkout');
  const order = await submitSepay(page);
  const { admin } = await openAdmin(page);
  await admin
    .getByRole('article')
    .filter({ hasText: order.id })
    .getByRole('button', { name: 'Hủy đơn', exact: true })
    .click();
  await admin
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Xác nhận hủy đơn' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Đơn hàng đã hủy', exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('img', { name: 'Mã QR thanh toán SePay' })
  ).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Thanh toán thành công', exact: true })
  ).toHaveCount(0);
  await admin.close();
});
