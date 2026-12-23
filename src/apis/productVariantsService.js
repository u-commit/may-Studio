export const PRODUCT_VARIANTS_STORAGE_KEY = 'may-studio-product-variants';
export const PRODUCT_VARIANTS_EVENT = 'may-studio:product-variants-updated';
// TODO(server): move variant reads and writes to documented backend endpoints when they are available.
/** Lấy màu sắc hex. */
export function getColorHex() {
  return '#d9dfd8';
}
/** Thực hiện chức năng slug. */
function slug(value) {
  return String(value ?? '')
    .replace(/[đĐ]/g, (letter) => (letter === 'Đ' ? 'D' : 'd'))
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .toLocaleUpperCase()
    .replace(/[^A-Z0-9-]+/g, '-')
    .replace(/^-|-$/g, '');
}
/** Tạo biến thể SKU. */
export function createVariantSKU(product, color, size) {
  const ProductCode =
    slug(product?.id ?? product?._id ?? product?.productId) ||
    slug(product?.name) ||
    'SP';
  return `${ProductCode}-${slug(color)}-${slug(size)}`;
}
export const createVarianSKU = createVariantSKU;
/** Tạo biến thể mã định danh. */
export function createVariantId() {
  return (
    globalThis?.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

/** Đọc stored các biến thể. */
function readStoredVariants() {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = getJSON(PRODUCT_VARIANTS_STORAGE_KEY, []);
    return Array.isArray(parsed)
      ? parsed.filter(
          (variant) =>
            variant &&
            typeof variant === 'object' &&
            !Array.isArray(variant) &&
            !isUneditedGeneratedSeed(variant)
        )
      : [];
  } catch {
    return [];
  }
}

/** Kiểm tra unedited generated seed. */
function isUneditedGeneratedSeed(variant) {
  const productId = String(variant.productId ?? '');
  const id = String(variant.id ?? '');
  const seedSuffix = id.startsWith(`${productId}-variant-`)
    ? id.slice(`${productId}-variant-`.length)
    : '';
  return Boolean(
    productId &&
    /^\d+$/.test(seedSuffix) &&
    variant.createdAt &&
    variant.createdAt === variant.updatedAt
  );
}

/** Lấy sản phẩm các biến thể. */
export function getProductVariants(products = []) {
  const productsById = new Map(
    products
      .map((product) => [
        String(product.id ?? product._id ?? product.productId ?? ''),
        product,
      ])
      .filter(([productId]) => productId)
  );
  const catalog = getJSON('may-studio-admin-catalog', {});
  const sizeOrder = Array.isArray(catalog?.sizes) && catalog.sizes.length ? catalog.sizes : ['S', 'M', 'L', 'XL', 'Freesize'];
  return readStoredVariants()
    .map((variant) => {
      const productId = String(variant.productId ?? '');
      const product = productsById.get(productId);
      if (!product || !String(variant.id ?? '').trim()) return null;

      const rawColor =
        typeof variant.color === 'string'
          ? { name: variant.color }
          : (variant.color ?? {});
      const colorName = String(rawColor.name ?? '').trim();
      const price = Number(variant.price);
      const rawSalePrice = variant.salePrice;
      const salePrice = rawSalePrice == null || rawSalePrice === '' ? 0 : Number(rawSalePrice);
      const stock = Number(variant.stock);

      return {
        ...variant,
        id: String(variant.id),
        productId,
        productName: product.name ?? variant.productName ?? '',
        productStatus: product.status ?? 'active',
        sku: String(variant.sku ?? ''),
        color: {
          ...rawColor,
          name: colorName,
          hex: rawColor.hex || catalog?.colorDetails?.[colorName] || getColorHex(colorName),
        },
        size: String(variant.size ?? ''),
        price: Number.isFinite(price) ? price : 0,
        salePrice: Number.isFinite(salePrice) && salePrice > 0 ? salePrice : null,
        stock: Number.isFinite(stock) ? Math.max(0, stock) : 0,
        image: variant.image || product.images?.[0] || '',
        isActive: Boolean(variant.isActive ?? variant.status === 'active'),
        status: (variant.isActive ?? variant.status === 'active') ? 'active' : 'inactive',
      };
    })
    .filter(Boolean)
    .sort((a, b) => (sizeOrder.indexOf(a.size) < 0 ? Number.MAX_SAFE_INTEGER : sizeOrder.indexOf(a.size)) - (sizeOrder.indexOf(b.size) < 0 ? Number.MAX_SAFE_INTEGER : sizeOrder.indexOf(b.size)));
}

/** Lưu sản phẩm các biến thể. */
export function saveProductVariants(variants) {
  if (!Array.isArray(variants)) return false;
  const normalized = variants.map((variant) => ({ ...variant, salePrice: variant.salePrice === '' || variant.salePrice == null || Number(variant.salePrice) <= 0 ? null : Number(variant.salePrice) }));
  if (!setJSON(PRODUCT_VARIANTS_STORAGE_KEY, normalized)) return false;
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(PRODUCT_VARIANTS_EVENT, { detail: normalized }));
  return true;
}

/** Xóa sản phẩm các biến thể. */
export function removeProductVariants(productId) {
  const normalizedId = String(productId ?? '');
  const current = readStoredVariants();
  const next = current.filter(
    (variant) => String(variant.productId ?? '') !== normalizedId
  );
  return next.length === current.length || saveProductVariants(next);
}

/** Kiểm tra biến thể tùy chọn used. */
export function isVariantOptionUsed(type, value) {
  /** Thực hiện xử lý trường dữ liệu matches. */
  const fieldMatches = (variant) => type === 'colors'
    ? String(typeof variant.color === 'string' ? variant.color : variant.color?.name).toLocaleLowerCase('vi') === String(value).toLocaleLowerCase('vi')
    : type === 'sizes' && String(variant.size).toLocaleLowerCase('vi') === String(value).toLocaleLowerCase('vi');
  return readStoredVariants().some(fieldMatches);
}

/** Thực hiện chức năng rename biến thể tùy chọn. */
export function renameVariantOption(type, oldValue, newValue) {
  if (!['colors', 'sizes'].includes(type)) return false;
  const variants = readStoredVariants();
  const changed = variants.map((variant) => {
    if (type === 'colors') {
      const color = typeof variant.color === 'string' ? { name: variant.color } : (variant.color ?? {});
      return color.name === oldValue ? { ...variant, color: { ...color, name: newValue } } : variant;
    }
    return variant.size === oldValue ? { ...variant, size: newValue } : variant;
  });
  if (JSON.stringify(changed) === JSON.stringify(variants)) return true;
  return saveProductVariants(changed);
}
import { getJSON, setJSON } from '../utils/storage.js';
