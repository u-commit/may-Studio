import { test, expect } from "@playwright/test";

const image = "/src/assets/images/Item2.1.jpg";
const products = [
  {
    id: "order-product",
    name: "Áo sơ mi thử nghiệm",
    category: "Áo",
    images: [image],
    status: "active",
  },
];

async function seed(page) {
  await page.addInitScript(
    ({ products, image }) => {
      if (localStorage.getItem("orders-e2e-seeded")) return;
      localStorage.setItem("orders-e2e-seeded", "true");
      localStorage.setItem(
        "may-studio-product-cache",
        JSON.stringify({
          '{"sortType":0}': { data: products, savedAt: Date.now() },
        }),
      );
      localStorage.setItem(
        "may-studio-product-variants",
        JSON.stringify([
          {
            id: "order-variant",
            productId: "order-product",
            sku: "AO-DEN-M",
            color: { name: "Đen", hex: "#000" },
            size: "M",
            isActive: true,
            price: 250000,
            stock: 5,
            image,
          },
        ]),
      );
      localStorage.setItem(
        "may-studio-cart",
        JSON.stringify([
          {
            id: "order-variant",
            variantId: "order-variant",
            productId: "order-product",
            name: products[0].name,
            image,
            color: "Đen",
            size: "M",
            price: 250000,
            quantity: 2,
            stock: 5,
          },
        ]),
      );
      localStorage.setItem("may-studio-orders", "[]");
    },
    { products, image },
  );
}

async function placeGuestOrder(page) {
  await page.goto("/checkout");
  await page.getByLabel("Họ và tên đệm").fill("Nguyễn Minh");
  await page.getByLabel("Tên *", { exact: true }).fill("An");
  await page.getByLabel("Địa chỉ đường").fill("12 Nguyễn Huệ");
  await page.getByLabel("Tỉnh / Thành phố").fill("TP. Hồ Chí Minh");
  await page.getByLabel("Quận / Huyện").fill("Quận 1");
  await page.getByLabel("Email *").fill("an@example.test");
  await page.getByLabel("Số điện thoại").fill("0912345678");
  await page.getByLabel("Ghi chú đơn hàng").fill("Giao giờ hành chính");
  await page.getByRole("button", { name: "ĐẶT HÀNG", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Cảm ơn bạn đã đặt hàng" }),
  ).toBeVisible();
  const order = await page.evaluate(
    () => JSON.parse(localStorage.getItem("may-studio-orders"))[0],
  );
  expect(order.status).toBe("pending");
  expect(await stock(page)).toBe(3);
  return order;
}

async function openAdminOrders(page) {
  await page.evaluate(() =>
    localStorage.setItem(
      "may-studio-session",
      JSON.stringify({
        token: "admin-test",
        user: {
          id: "admin",
          email: "admin@gmail.com",
          role: "admin",
          name: "Quản trị viên",
        },
      }),
    ),
  );
  await page.goto("/admin");
  const navigation = page.getByRole("button", {
    name: "Đơn hàng",
    exact: true,
  });
  await navigation.click();
  await expect(navigation).toHaveAttribute("aria-current", "page");
  return page.getByRole("region", { name: "Quản lý đơn hàng", exact: true });
}

const stock = (page) =>
  page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("may-studio-product-variants"))[0].stock,
  );
const status = (page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem("may-studio-orders"))[0].status,
  );

for (const width of [390, 1440]) {
  test(`khách đặt hàng và admin xác nhận đơn (${width}px)`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await seed(page);
    const order = await placeGuestOrder(page);
    const orders = await openAdminOrders(page);
    const card = orders.getByRole("article").filter({ hasText: order.id });
    const pendingBadge = card.getByText("Chờ xác nhận", { exact: true });
    await expect(pendingBadge).toHaveCSS(
      "background-color",
      "rgb(255, 255, 255)",
    );
    await expect(pendingBadge).toHaveCSS("border-color", "rgb(0, 0, 0)");
    await card.getByRole("button", { name: "Chi tiết", exact: true }).click();
    const detail = orders.getByRole("region", { name: `Chi tiết ${order.id}` });
    for (const text of [
      order.id,
      "Nguyễn Minh An",
      "0912345678",
      "12 Nguyễn Huệ",
      "Giao giờ hành chính",
      "Thanh toán khi nhận hàng (COD)",
      products[0].name,
      "Màu: Đen",
      "Size: M",
      "Số lượng: 2",
      "Đơn giá: 250.000 ₫",
      "Tổng tiền: 500.000 ₫",
    ]) {
      await expect(detail).toContainText(text);
    }
    await expect(detail).toContainText("Ngày tạo");
    await card
      .getByRole("button", { name: "Xác nhận đơn", exact: true })
      .click();
    const dialog = page.getByRole("alertdialog", { name: "Xác nhận đơn hàng" });
    await expect(dialog).toContainText(order.id);
    expect(await status(page)).toBe("pending");
    await dialog.getByRole("button", { name: "Quay lại", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    expect(await status(page)).toBe("pending");
    await card
      .getByRole("button", { name: "Xác nhận đơn", exact: true })
      .click();
    await dialog.getByRole("button", { name: "Xác nhận", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(card.getByText("Đã xác nhận", { exact: true })).toBeVisible();
    await expect(card.getByText("Đã xác nhận", { exact: true })).toHaveCSS(
      "background-color",
      "rgb(0, 0, 0)",
    );
    await expect(card.getByText("Đã xác nhận", { exact: true })).toHaveCSS(
      "color",
      "rgb(255, 255, 255)",
    );
    await expect(
      detail.getByText("Đã xác nhận", { exact: true }),
    ).toBeVisible();
    expect(await status(page)).toBe("confirmed");
    expect(await stock(page)).toBe(3);
    await orders.getByLabel("Lọc trạng thái").selectOption("confirmed");
    await expect(card).toBeVisible();
    await expect(page.locator("body")).toHaveJSProperty(
      "scrollWidth",
      await page.evaluate(() => innerWidth),
    );
    await page.screenshot({
      path: testInfo.outputPath(`orders-${width}.png`),
      fullPage: true,
    });
    await page.reload();
    await page.getByRole("button", { name: "Đơn hàng", exact: true }).click();
    await expect(card.getByText("Đã xác nhận", { exact: true })).toBeVisible();
    if (width === 1440) {
      for (const [action, label] of [
        ["Giao hàng", "Đang giao"],
        ["Hoàn tất đơn", "✓ Hoàn tất"],
      ]) {
        await card.getByRole("button", { name: action, exact: true }).click();
        await page
          .getByRole("alertdialog")
          .getByRole("button", { name: "Xác nhận", exact: true })
          .click();
        await expect(card.getByText(label, { exact: true })).toBeVisible();
        await expect(detail.getByText(label, { exact: true })).toBeVisible();
        if (action === "Giao hàng") {
          await expect(card.getByText(label, { exact: true })).toHaveCSS(
            "text-decoration-line",
            "underline",
          );
          await expect(card.getByText(label, { exact: true })).toHaveCSS(
            "background-color",
            "rgb(0, 0, 0)",
          );
          await expect(card.getByText(label, { exact: true })).toHaveCSS(
            "color",
            "rgb(255, 255, 255)",
          );
        } else {
          await expect(card.getByText(label, { exact: true })).toHaveCSS(
            "background-color",
            "rgb(255, 255, 255)",
          );
          await expect(card.getByText(label, { exact: true })).toHaveCSS(
            "color",
            "rgb(0, 0, 0)",
          );
        }
      }
      expect(await status(page)).toBe("done");
      expect(await stock(page)).toBe(3);
      await expect(
        card.getByRole("button", { name: "Hủy đơn", exact: true }),
      ).toHaveCount(0);
    }
  });
}

test("hủy đơn cần xác nhận, hoàn kho một lần và cập nhật panel ngay", async ({
  page,
}, testInfo) => {
  await seed(page);
  const order = await placeGuestOrder(page);
  const orders = await openAdminOrders(page);
  const card = orders.getByRole("article");
  await card.getByRole("button", { name: "Hủy đơn", exact: true }).click();
  const dialog = page.getByRole("alertdialog", { name: "Hủy đơn hàng" });
  await expect(dialog).toContainText(
    "Tồn kho của các sản phẩm trong đơn sẽ được hoàn lại khi hủy.",
  );
  await expect(dialog).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(dialog).toHaveCSS("color", "rgb(51, 51, 51)");
  await page.screenshot({
    path: testInfo.outputPath("cancel-confirmation.png"),
  });
  await dialog.getByRole("button", { name: "Quay lại", exact: true }).click();
  expect(await stock(page)).toBe(3);
  expect(await status(page)).toBe("pending");
  await card.getByRole("button", { name: "Hủy đơn", exact: true }).click();
  await dialog
    .getByRole("button", { name: "Xác nhận hủy đơn", exact: true })
    .click();
  await expect(card.getByText("Đã hủy", { exact: true })).toBeVisible();
  await expect(card.getByText("Đã hủy", { exact: true })).toHaveCSS(
    "color",
    "rgb(85, 85, 85)",
  );
  await expect(card.getByText("Đã hủy", { exact: true })).toHaveCSS(
    "text-decoration-line",
    "line-through",
  );
  await expect(
    orders.getByRole("region", { name: `Chi tiết ${order.id}` }),
  ).toContainText("Đã hủy");
  expect(await stock(page)).toBe(5);
  await expect(
    card.getByRole("button", { name: "Hủy đơn", exact: true }),
  ).toHaveCount(0);
});

test("lỗi lưu trạng thái hiển thị toast trắng đen, giữ nguyên trạng thái", async ({
  page,
}) => {
  await seed(page);
  await placeGuestOrder(page);
  const orders = await openAdminOrders(page);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "may-studio-orders") throw new Error("Hết dung lượng");
      return original.call(this, key, value);
    };
  });
  await orders
    .getByRole("button", { name: "Xác nhận đơn", exact: true })
    .click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Xác nhận", exact: true })
    .click();
  const alert = page.getByRole("alert");
  await expect(alert).toContainText("Không thể lưu trạng thái đơn hàng.");
  await expect(alert).toHaveCSS("color", "rgb(0, 0, 0)");
  await expect(alert).toHaveCSS("background-color", "rgb(255, 255, 255)");
  expect(await status(page)).toBe("pending");
});
