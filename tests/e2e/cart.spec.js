import { test, expect } from '@playwright/test';

for (const width of [390, 1440]) {
  test(`thêm sản phẩm rồi xem giỏ hiển thị đúng danh sách và giữ sau tải lại (${width}px)`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => {
      if (localStorage.getItem('cart-e2e-seeded')) return;
      localStorage.setItem('cart-e2e-seeded', 'true');
      const product = {
        id: 'cart-product',
        name: 'Áo sơ mi trong giỏ',
        category: 'Áo',
        status: 'active',
        images: ['/src/assets/images/Item2.1.jpg'],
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
            id: 'cart-variant',
            productId: product.id,
            color: { name: 'Đen', hex: '#000' },
            size: 'M',
            sku: 'AO-DEN-M',
            isActive: true,
            price: 250000,
            stock: 5,
            image: product.images[0],
          },
        ])
      );
      localStorage.setItem('may-studio-cart', '[]');
    });
    await page.goto('/shop');
    const card = page.getByRole('article').filter({
      has: page.getByRole('heading', {
        name: 'Áo sơ mi trong giỏ',
        exact: true,
      }),
    });
    await card
      .getByRole('button', { name: 'Thêm Giỏ Hàng', exact: true })
      .click();
    await expect(page.getByText('Giỏ hàng (1)', { exact: true })).toBeVisible();
    await page
      .getByRole('button', { name: 'Xem giỏ hàng', exact: true })
      .click();
    await expect(page).toHaveURL(/\/cart$/);
    const main = page.getByRole('main');
    await expect(
      main.getByText('Áo sơ mi trong giỏ', { exact: true })
    ).toBeVisible();
    await expect(main).toContainText('Màu: Đen · Size: M');
    await expect(main.getByRole('cell', { name: /AO-DEN-M$/ })).toBeVisible();
    const summary = main.getByRole('complementary', {
      name: 'Tổng tiền giỏ hàng',
    });
    await expect(summary.getByText('250.000 ₫', { exact: true })).toHaveCount(
      2
    );
    await expect(
      main.getByText('Giỏ hàng của bạn đang trống.', { exact: false })
    ).toHaveCount(0);
    await main
      .getByRole('button', { name: 'Tăng số lượng', exact: true })
      .click();
    await expect(summary.getByText('500.000 ₫', { exact: true })).toHaveCount(
      2
    );
    await page.reload();
    await expect(
      main.getByText('Áo sơ mi trong giỏ', { exact: true })
    ).toBeVisible();
    await expect(summary.getByText('500.000 ₫', { exact: true })).toHaveCount(
      2
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true);
    expect(
      await page.evaluate(
        () => JSON.parse(localStorage.getItem('may-studio-cart'))[0].quantity
      )
    ).toBe(2);
    await page.screenshot({
      path: testInfo.outputPath(`cart-${width}.png`),
      fullPage: true,
    });
    await main
      .getByRole('button', { name: 'Tiến hành thanh toán', exact: true })
      .click();
    await expect(page).toHaveURL(/\/checkout$/);
    await expect(
      main.getByText('Áo sơ mi trong giỏ', { exact: true })
    ).toBeVisible();
  });
}

test('hiển thị nhiều sản phẩm, xóa từng món và xóa toàn bộ giỏ hàng', async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('cart-list-e2e-seeded')) return;
    localStorage.setItem('cart-list-e2e-seeded', 'true');
    const products = [
      {
        id: 'cart-shirt',
        name: 'Áo sơ mi trong giỏ',
        category: 'Áo',
        status: 'active',
        images: [],
      },
      {
        id: 'cart-trousers',
        name: 'Quần trong giỏ',
        category: 'Quần',
        status: 'active',
        images: [],
      },
    ];
    const variants = products.map((product, index) => ({
      id: `list-variant-${index}`,
      productId: product.id,
      color: { name: 'Đen', hex: '#000' },
      size: 'M',
      isActive: true,
      price: index ? 350000 : 250000,
      stock: 5,
    }));
    localStorage.setItem(
      'may-studio-product-cache',
      JSON.stringify({
        '{"sortType":0}': { data: products, savedAt: Date.now() },
      })
    );
    localStorage.setItem(
      'may-studio-product-variants',
      JSON.stringify(variants)
    );
    localStorage.setItem(
      'may-studio-cart',
      JSON.stringify(
        variants.map((variant, index) => ({
          id: variant.id,
          variantId: variant.id,
          productId: variant.productId,
          name: products[index].name,
          color: 'Đen',
          size: 'M',
          quantity: 1,
          price: variant.price,
          stock: variant.stock,
        }))
      )
    );
  });
  await page.goto('/cart');
  const main = page.getByRole('main');
  const table = main.getByRole('table');
  await expect(
    table.getByRole('link', { name: 'Áo sơ mi trong giỏ', exact: true })
  ).toBeVisible();
  await expect(
    table.getByRole('link', { name: 'Quần trong giỏ', exact: true })
  ).toBeVisible();
  const summary = main.getByRole('complementary', {
    name: 'Tổng tiền giỏ hàng',
  });
  await expect(summary.getByText('600.000 ₫', { exact: true })).toHaveCount(2);
  await main
    .getByRole('button', {
      name: 'Xóa Áo sơ mi trong giỏ khỏi giỏ hàng',
      exact: true,
    })
    .click();
  await expect(
    table.getByRole('link', { name: 'Áo sơ mi trong giỏ', exact: true })
  ).toHaveCount(0);
  await expect(summary.getByText('350.000 ₫', { exact: true })).toHaveCount(2);
  await main.getByRole('button', { name: 'Xóa giỏ hàng', exact: true }).click();
  await expect(
    main.getByRole('heading', { name: 'Giỏ hàng của bạn đang trống.' })
  ).toBeVisible();
  expect(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('may-studio-cart'))
    )
  ).toEqual([]);
  await page.reload();
  await expect(
    main.getByRole('heading', { name: 'Giỏ hàng của bạn đang trống.' })
  ).toBeVisible();
  await main
    .getByRole('button', { name: 'Tiếp tục mua sắm', exact: true })
    .click();
  await expect(page).toHaveURL(/\/shop$/);
});
