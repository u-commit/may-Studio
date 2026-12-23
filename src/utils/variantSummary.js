/** Lấy biến thể summary. */
export function getVariantSummary(variants = []) {
  const selling = getSellingInfo(variants);
  const colors = [
    ...new Set(
      variants
        .map((item) => String(item.color?.name ?? item.color ?? '').trim())
        .filter(Boolean)
    ),
  ];
  const sizes = [
    ...new Set(
      variants.map((item) => String(item.size ?? '').trim()).filter(Boolean)
    ),
  ];
  const stock = selling.stock;
  const activeCount = variants.filter(
    (item) => item.isActive ?? item.status === 'active'
  ).length;

  return {
    count: variants.length,
    stock,
    activeCount,
    status: selling.inStock ? 'Còn hàng' : 'Hết hàng',
    priceRange: selling.minPrice === selling.maxPrice
      ? (selling.minPrice ? `${selling.minPrice.toLocaleString('vi-VN')} ₫` : '—')
      : `${selling.minPrice.toLocaleString('vi-VN')} – ${selling.maxPrice.toLocaleString('vi-VN')} ₫`,
    colorSize: `${colors.join(', ') || '—'} · ${sizes.join(', ') || '—'}`,
  };
}
import { getSellingInfo } from './sellingInfo.js';
