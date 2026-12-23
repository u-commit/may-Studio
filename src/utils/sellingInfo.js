/** Lấy selling info. */
export function getSellingInfo(variants = []) {
  /** Thực hiện xử lý trạng thái hoạt động. */
  const active = (Array.isArray(variants) ? variants : []).filter((variant) => Boolean(variant?.isActive ?? variant?.status === 'active'));
  const prices = active.map((variant) => {
    const salePrice = Number(variant.salePrice);
    const price = Number(variant.price);
    return Number.isFinite(salePrice) && salePrice > 0 ? salePrice : Number.isFinite(price) && price > 0 ? price : 0;
  }).filter((price) => price > 0);
  const stock = active.reduce((sum, variant) => {
    const amount = Number(variant.stock);
    return sum + (Number.isFinite(amount) && amount > 0 ? amount : 0);
  }, 0);
  return { minPrice: prices.length ? Math.min(...prices) : 0, maxPrice: prices.length ? Math.max(...prices) : 0, stock, inStock: stock > 0 };
}
