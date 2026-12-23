import { createVariantId, createVariantSKU, getColorHex } from '../apis/productVariantsService.js';

/** Tạo biến thể matrix. */
export function createVariantMatrix(product, colors, sizes, existing = [], defaults = {}) {
  const combinations = new Set(existing.filter((item) => String(item.productId) === String(product.id)).map((item) => `${String(item.color?.name ?? item.color).toLocaleLowerCase('vi')}\0${String(item.size).toLocaleLowerCase('vi')}`));
  const usedSkus = new Set(existing.map((item) => String(item.sku).trim().toLocaleLowerCase('vi')));
  const rows = [];
  for (const color of colors) for (const size of sizes) {
    const combination = `${String(color).toLocaleLowerCase('vi')}\0${String(size).toLocaleLowerCase('vi')}`;
    if (combinations.has(combination)) continue;
    let sku = createVariantSKU(product, color, size);
    let suffix = 2;
    while (usedSkus.has(sku.toLocaleLowerCase('vi'))) sku = `${createVariantSKU(product, color, size)}-${suffix++}`;
    usedSkus.add(sku.toLocaleLowerCase('vi'));
    rows.push({ id: createVariantId(), productId: String(product.id), productName: product.name, color: { name: color, hex: getColorHex(color) }, size, sku, price: Number(defaults.price) || 0, salePrice: defaults.salePrice === '' || defaults.salePrice == null || Number(defaults.salePrice) <= 0 ? null : Number(defaults.salePrice), stock: Number(defaults.stock) || 0, isActive: true, status: 'active', images: [], image: '' });
    combinations.add(combination);
  }
  return rows;
}
