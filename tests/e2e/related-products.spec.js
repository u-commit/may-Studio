import { test, expect } from "@playwright/test";
import { Buffer } from "node:buffer";

const base64 =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==";
const imageCases = [
  ["đường dẫn tương đối", "/src/assets/images/Item2.1.jpg"],
  ["URL tuyệt đối", "https://images.example.test/product.png"],
  ["base64", base64],
];

for (const width of [390, 1440]) {
  for (const [kind, image] of imageCases) {
    for (const target of ["ảnh", "tên"]) {
      test(`bấm ${target} liên quan (${kind}, ${width}px) đổi URL, tên và cuộn lên đầu`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.route("https://images.example.test/**", (route) =>
          route.fulfill({
            contentType: "image/png",
            body: Buffer.from(base64.split(",")[1], "base64"),
          }),
        );
        const nextId = "related-b / mây";
        await page.addInitScript(
          ({ image, nextId }) => {
            const products = [
              {
                id: "related-a",
                name: "Áo ban đầu",
                category: "Áo",
                images: [image],
                status: "active",
              },
              {
                id: nextId,
                name: "Áo liên quan mới",
                category: "Áo",
                images: [image],
                status: "active",
              },
            ];
            localStorage.setItem(
              "may-studio-product-cache",
              JSON.stringify({
                '{"sortType":0}': { data: products, savedAt: Date.now() },
              }),
            );
            localStorage.setItem(
              "may-studio-product-variants",
              JSON.stringify(
                products.map((product, index) => ({
                  id: `related-v${index}`,
                  productId: product.id,
                  color: { name: "Đen", hex: "#000" },
                  size: "M",
                  isActive: true,
                  price: 200000,
                  stock: 10,
                  image,
                })),
              ),
            );
          },
          { image, nextId },
        );
        await page.goto("/product/related-a");
        await expect(
          page.getByRole("heading", { name: "Áo ban đầu", exact: true }),
        ).toBeVisible();
        await page.getByRole("button", { name: "Tăng số lượng" }).click();
        await expect(page.getByLabel("Số lượng sản phẩm")).toContainText("2");
        const related = page.getByRole("region", {
          name: "SẢN PHẨM LIÊN QUAN",
        });
        const imageLink = related.getByRole("link", {
          name: "Xem chi tiết Áo liên quan mới",
          exact: true,
        });
        const nameLink = related.getByRole("link", {
          name: "Áo liên quan mới",
          exact: true,
        });
        const expectedPath = `/product/${encodeURIComponent(nextId)}`;
        await expect(imageLink).toHaveAttribute("href", expectedPath);
        await expect(nameLink).toHaveAttribute("href", expectedPath);
        await expect(imageLink.locator("img")).toHaveAttribute("src", image);
        const link = target === "ảnh" ? imageLink : nameLink;
        await link.scrollIntoViewIfNeeded();
        expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
        if (target === "ảnh") await link.locator("img").click();
        else await link.click();
        await expect(page).toHaveURL(
          new URL(expectedPath, "http://127.0.0.1:4186").href,
        );
        await expect(
          page.getByRole("heading", { name: "Áo liên quan mới", exact: true }),
        ).toBeVisible();
        await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
        await expect(page.getByLabel("Số lượng sản phẩm")).toContainText("1");
        await expect(
          page.getByRole("button", { name: "Giảm số lượng" }),
        ).toBeDisabled();
      });
    }
  }
}
