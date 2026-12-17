import { test, expect } from "@playwright/test";

const photo = {
  name: "giao-hang.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
    "base64",
  ),
};
const admin = {
  id: "admin",
  email: "admin@gmail.com",
  role: "admin",
  name: "Quản trị viên",
};
const shipper = {
  id: "SP-0217",
  email: "shipper@gmail.com",
  role: "shipper",
  name: "Trần Văn Nam",
};
async function seed(page, status = "pending", paymentMethod = "cod") {
  await page.addInitScript(
    ({ status, paymentMethod, admin }) => {
      if (localStorage.getItem("shipper-seeded")) return;
      localStorage.setItem("shipper-seeded", "true");
      localStorage.setItem(
        "may-studio-session",
        JSON.stringify({ token: "demo-admin-session", user: admin }),
      );
      localStorage.setItem(
        "may-studio-product-cache",
        JSON.stringify({ '{"sortType":0}': { data: [], savedAt: Date.now() } }),
      );
      localStorage.setItem("may-studio-admin-products", "[]");
      localStorage.setItem(
        "may-studio-product-variants",
        JSON.stringify([
          {
            id: "v1",
            productId: "p1",
            stock: 3,
            price: 250000,
            isActive: true,
          },
        ]),
      );
      localStorage.setItem(
        "may-studio-orders",
        JSON.stringify([
          {
            id: "DH-SHIPPER",
            createdAt: "2026-12-10T02:00:00.000Z",
            status,
            paymentMethod,
            ...(paymentMethod === "sepay" ? { paymentStatus: "pending" } : {}),
            customer: {
              userId: "buyer",
              name: "Nguyễn Mai",
              phone: "0912345678",
              address: "12 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh",
            },
            items: [
              {
                variantId: "v1",
                name: "Áo linen",
                color: "Trắng",
                size: "M",
                quantity: 2,
                price: 250000,
              },
            ],
            total: 500000,
          },
        ]),
      );
    },
    { status, paymentMethod, admin },
  );
}
async function signInAs(page, user, path) {
  await page.evaluate(
    (user) =>
      localStorage.setItem(
        "may-studio-session",
        JSON.stringify({ token: `demo-${user.role}-session`, user }),
      ),
    user,
  );
  await page.goto(path);
}
async function adminOrders(page) {
  await signInAs(page, admin, "/admin");
  await page.getByRole("button", { name: "Đơn hàng", exact: true }).click();
  return page.getByRole("region", { name: "Quản lý đơn hàng" });
}
const stored = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("may-studio-orders"))[0]);

test("báo cáo thu chi theo năm, lưu khoản chi và tải Excel", async ({ page }, testInfo) => {
  await page.clock.setFixedTime(new Date("2026-12-11T09:00:00Z"));
  await seed(page, "done");
  await page.goto("/admin");
  const panel = page.getByRole("region", { name: "Thu chi theo tháng" });
  await expect(panel).toContainText("500.000 ₫");
  await expect(page.getByRole("button", { name: /Đơn chờ shipper nhận|Shipper đã bắt đầu giao/ })).toHaveCount(0);
  async function add(date, amount, description) {
    await panel.getByRole("button", { name: "Ghi khoản chi" }).click();
    await panel.getByLabel("Ngày chi").fill(date);
    await panel.getByLabel("Nội dung chi").fill(description);
    await panel.getByLabel("Số tiền (đồng)").fill(amount);
    await panel.getByRole("button", { name: "Lưu khoản chi" }).click();
  }
  await add("2025-11-25", "60000", "Hộp giấy");
  await expect(panel.getByLabel("Năm báo cáo")).toHaveValue("2025");
  await expect(panel).toContainText("60.000 ₫");
  await expect(panel).not.toContainText("500.000 ₫");
  await add("2026-12-10", "25000", "Phí giao hàng");
  await page.reload();
  await expect(panel.getByLabel("Năm báo cáo")).toHaveValue("2026");
  await panel.getByText("Xem bảng thu chi").click();
  const december = panel.getByRole("row", { name: /12\/2026/ });
  await expect(december).toContainText("500.000 ₫");
  await expect(december).toContainText("25.000 ₫");
  const downloaded = page.waitForEvent("download");
  await panel.getByRole("button", { name: "Xuất Excel" }).click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toBe("thu-chi-2026.xlsx");
  await file.saveAs(testInfo.outputPath("thu-chi-2026.xlsx"));
});

for (const width of [390, 1440]) {
  test(`admin xác nhận → shipper giao có ảnh → admin và khách xem ảnh (${width}px)`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await seed(page);
    await page.goto("/admin");
    await expect(
      page.getByRole("region", { name: "Thu chi theo tháng" }),
    ).toContainText("Chưa có giao dịch");
    await page.getByRole("button", { name: "Xem đơn DH-SHIPPER" }).click();
    await page
      .getByRole("button", { name: "Xác nhận đơn", exact: true })
      .click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Xác nhận", exact: true })
      .click();
    await page.getByRole("button", { name: "Đóng chi tiết" }).click();
    await expect(page.getByRole("article")).toContainText(
      "Đang chờ shipper nhận",
    );

    await signInAs(page, shipper, "/shipper");
    await expect(
      page.getByRole("link", { name: "0912345678" }),
    ).toHaveAttribute("href", "tel:0912345678");
    await expect(page.getByRole("article")).toContainText("500.000 ₫");
    await page.getByRole("button", { name: "Nhận đơn", exact: true }).click();
    await expect(
      page.getByRole("tab", { name: /Đơn của tôi/ }),
    ).toHaveAttribute("aria-selected", "true");
    expect((await stored(page)).status).toBe("assigned");

    const orders = await adminOrders(page);
    await orders.getByLabel("Lọc trạng thái").selectOption("assigned");
    await expect(orders.getByRole("article")).toContainText("Shipper đã nhận");
    await expect(
      orders.getByRole("button", { name: "Hoàn tất đơn", exact: true }),
    ).toHaveCount(0);
    await orders.getByRole("button", { name: "Chi tiết", exact: true }).click();
    await expect(page.getByRole("dialog")).toContainText(
      "Trần Văn Nam · SP-0217",
    );
    await page.getByRole("button", { name: "Đóng chi tiết" }).click();

    await signInAs(page, shipper, "/shipper");
    await page.getByRole("tab", { name: /Đơn của tôi/ }).click();
    await page
      .getByRole("button", { name: "Bắt đầu giao", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Chụp ảnh giao hàng", exact: true })
      .click();
    const capture = page.getByRole("dialog");
    const complete = capture.getByRole("button", {
      name: "Xác nhận đã giao",
      exact: true,
    });
    await expect(complete).toBeDisabled();
    await expect(capture).toContainText(
      "Cần chụp ảnh trước khi xác nhận giao hàng.",
    );
    await capture
      .getByLabel("Ảnh xác nhận giao hàng", { exact: true })
      .setInputFiles(photo);
    await expect(
      capture.getByAltText("Ảnh giao hàng đơn DH-SHIPPER"),
    ).toBeVisible();
    await expect(capture).toContainText("Không có vị trí");
    await expect(complete).toBeEnabled();
    await page.screenshot({
      path: testInfo.outputPath(`capture-${width}.png`),
      fullPage: true,
    });
    await complete.click();
    await expect(page.getByRole("status")).toContainText(
      "Đã gửi ảnh lên hệ thống",
    );
    const done = await stored(page);
    expect(done.status).toBe("done");
    expect(done.deliveryProof.image).toMatch(/^data:image\/jpeg;base64,/);
    expect(done.deliveryProof.image.length).toBeLessThanOrEqual(512 * 1024);
    expect(done.deliveryProof.uploadedBy).toBe("SP-0217");
    expect(done.deliveryProof.location).toBeNull();

    await adminOrders(page);
    await expect(
      page.getByRole("article").getByText("Hoàn tất", { exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Chi tiết", exact: true }).click();
    await expect(
      page.getByAltText("Ảnh xác nhận giao hàng đơn DH-SHIPPER", {
        exact: true,
      }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Phóng to ảnh xác nhận giao hàng" })
      .click();
    await expect(
      page.getByAltText("Ảnh xác nhận giao hàng đơn DH-SHIPPER phóng to"),
    ).toBeVisible();
    await page.getByRole("button", { name: "Đóng ảnh", exact: true }).click();
    await page.screenshot({
      path: testInfo.outputPath(`proof-admin-${width}.png`),
      fullPage: true,
    });
    await page.getByRole("button", { name: "Đóng chi tiết" }).click();
    await page.getByRole("button", { name: "Tổng quan", exact: true }).click();
    await expect(
      page
        .getByRole("region", { name: "Thu chi theo tháng" })
        .getByRole("img"),
    ).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath(`overview-${width}.png`),
      fullPage: true,
    });
    expect(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
    ).toBe(true);

    await page.evaluate(() => {
      const orders = JSON.parse(localStorage.getItem("may-studio-orders"));
      localStorage.setItem(
        "may-studio-orders",
        JSON.stringify([
          ...orders,
          {
            ...orders[0],
            id: "DH-OTHER",
            customer: { ...orders[0].customer, userId: "other" },
          },
        ]),
      );
    });
    await signInAs(
      page,
      {
        id: "buyer",
        email: "buyer@example.test",
        username: "buyer@example.test",
        name: "Nguyễn Mai",
        role: "user",
      },
      "/user",
    );
    await page.getByRole("button", { name: "Đơn hàng", exact: true }).click();
    await expect(
      page.getByAltText("Ảnh xác nhận giao hàng đơn DH-SHIPPER", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.getByText("Mã đơn: DH-OTHER")).toHaveCount(0);
  });
}

test("hết bộ nhớ giữ nguyên đơn đang giao và có thể gửi lại ảnh; ghi nhận vị trí", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({
    latitude: 10.7769,
    longitude: 106.7009,
    accuracy: 20,
  });
  await seed(page, "confirmed");
  await page.goto("/admin");
  await signInAs(page, shipper, "/shipper");
  await page.getByRole("button", { name: "Nhận đơn", exact: true }).click();
  await page.getByRole("button", { name: "Bắt đầu giao", exact: true }).click();
  await page
    .getByRole("button", { name: "Chụp ảnh giao hàng", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByLabel("Ảnh xác nhận giao hàng", { exact: true })
    .setInputFiles(photo);
  await expect(page.getByRole("dialog")).toContainText("Đã ghi nhận vị trí");
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    window.restoreOrderWrite = () => {
      Storage.prototype.setItem = original;
    };
    Storage.prototype.setItem = function (key, value) {
      if (key === "may-studio-orders") throw new Error("quota");
      return original.call(this, key, value);
    };
  });
  await page
    .getByRole("button", { name: "Xác nhận đã giao", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Không đủ bộ nhớ để lưu ảnh, hãy thử ảnh nhỏ hơn.",
  );
  expect((await stored(page)).status).toBe("shipping");
  expect((await stored(page)).deliveryProof).toBeUndefined();
  await page.evaluate(() => window.restoreOrderWrite());
  await page
    .getByRole("button", { name: "Xác nhận đã giao", exact: true })
    .click();
  expect((await stored(page)).deliveryProof.location).toMatchObject({
    lat: 10.7769,
    lng: 106.7009,
  });
});

test("SePay đã trả tiền thu hộ 0 đồng; hủy assigned hoàn kho một lần", async ({
  page,
}) => {
  await seed(page, "pending", "sepay");
  await page.goto("/admin");
  await page.getByRole("button", { name: "Đơn hàng", exact: true }).click();
  await page
    .getByRole("button", { name: "Xác nhận đã nhận tiền", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Đã kiểm tra và nhận đủ tiền" })
    .click();
  await page.getByRole("button", { name: "Đóng chi tiết" }).click();
  await signInAs(page, shipper, "/shipper");
  await expect(page.getByRole("article")).toContainText("Đã thanh toán");
  await expect(
    page.getByRole("article").getByText("0 ₫", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Nhận đơn", exact: true }).click();
  await adminOrders(page);
  await page.getByRole("button", { name: "Hủy đơn", exact: true }).click();
  await page
    .getByRole("button", { name: "Xác nhận hủy đơn", exact: true })
    .click();
  expect((await stored(page)).status).toBe("cancelled");
  expect((await stored(page)).paymentStatus).toBe("paid");
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("may-studio-product-variants"))[0]
          .stock,
    ),
  ).toBe(5);
});

test("đăng nhập demo shipper và bảo vệ route theo vai trò", async ({
  page,
}) => {
  await page.goto("/shipper");
  await expect(page).toHaveURL("/");
  await page.goto("/account");
  await page
    .getByLabel("Email hoặc số điện thoại", { exact: true })
    .fill("shipper@gmail.com");
  await page.getByLabel(/^Mật khẩu/).fill("sai-mat-khau");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page.getByRole("alert").first()).toContainText(
    "Email hoặc mật khẩu shipper không đúng.",
  );
  await page.getByLabel(/^Mật khẩu/).fill("123456");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL("/shipper");
  await expect(
    page.getByRole("heading", { name: "Giao hàng", exact: true }),
  ).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL("/");
  await signInAs(page, { ...shipper, id: "other" }, "/shipper");
  await expect(page).toHaveURL("/");
});

test("nén ảnh lớn, từ chối tệp lỗi và cho phép chọn lại", async ({ page }) => {
  await seed(page, "confirmed");
  await page.goto("/admin");
  await signInAs(page, shipper, "/shipper");
  await page.getByRole("button", { name: "Nhận đơn", exact: true }).click();
  await page.getByRole("button", { name: "Bắt đầu giao", exact: true }).click();
  await page
    .getByRole("button", { name: "Chụp ảnh giao hàng", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  const input = dialog.getByLabel("Ảnh xác nhận giao hàng", { exact: true });
  await input.setInputFiles({
    name: "loi.png",
    mimeType: "image/png",
    buffer: Buffer.from("invalid image"),
  });
  await expect(dialog.getByRole("alert")).toContainText("Không đọc được ảnh");
  await expect(
    dialog.getByRole("button", { name: "Xác nhận đã giao" }),
  ).toBeDisabled();
  const large = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 3200;
    canvas.height = 2400;
    const ctx = canvas.getContext("2d");
    const pixels = ctx.createImageData(canvas.width, canvas.height);
    let random = 17;
    for (let i = 0; i < pixels.data.length; i += 4) {
      random = (random * 1664525 + 1013904223) >>> 0;
      pixels.data[i] = random & 255;
      pixels.data[i + 1] = (random >>> 8) & 255;
      pixels.data[i + 2] = (random >>> 16) & 255;
      pixels.data[i + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  const original = Buffer.from(large, "base64");
  expect(original.length).toBeGreaterThan(512 * 1024);
  await input.setInputFiles({
    name: "anh-dien-thoai.png",
    mimeType: "image/png",
    buffer: original,
  });
  const preview = dialog.getByAltText("Ảnh giao hàng đơn DH-SHIPPER");
  await expect(preview).toBeVisible({ timeout: 15000 });
  await expect
    .poll(() => preview.evaluate((img) => img.naturalWidth))
    .toBeGreaterThan(0);
  const dimensions = await preview.evaluate((img) => ({
    width: img.naturalWidth,
    height: img.naturalHeight,
    bytes: img.src.length,
  }));
  expect(Math.max(dimensions.width, dimensions.height)).toBeLessThanOrEqual(
    1280,
  );
  expect(dimensions.bytes).toBeLessThanOrEqual(512 * 1024);
  await expect(dialog.getByRole("alert")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Xác nhận đã giao" }).click();
  expect((await stored(page)).status).toBe("done");
});
