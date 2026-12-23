import {
  createVariantId,
  getColorHex,
  PRODUCT_VARIANTS_STORAGE_KEY,
  saveProductVariants as writeLegacyVariants,
} from './productVariantsService.js';
import {
  hasVariantErrors,
  validateVariants,
} from '../utils/variantValidation.js';
import { getJSON } from '../utils/storage.js';

// One switch selects the future API adapter; endpoints are not available yet.
export const USE_MOCK_VARIANT_API = true;
export const VARIANT_MOCK_DELAY_MS = 80;

/** Thực hiện xử lý wait. */
const wait = () =>
  new Promise((resolve) => setTimeout(resolve, VARIANT_MOCK_DELAY_MS));
/** Thực hiện xử lý clone. */
const clone = (items) =>
  items.map((item) => ({
    ...item,
    color:
      typeof item.color === 'string'
        ? { name: item.color }
        : { ...(item.color ?? {}) },
    images: [...(item.images ?? (item.image ? [item.image] : []))],
  }));

/** Chuẩn hóa biến thể. */
function normalizeVariant(variant) {
  const images = [
    ...(variant.images ?? (variant.image ? [variant.image] : [])),
  ];
  const isActive = Boolean(variant.isActive ?? variant.status === 'active');
  const color =
    typeof variant.color === 'string'
      ? { name: variant.color }
      : (variant.color ?? {});
  return {
    ...variant,
    id: String(variant.id ?? createVariantId()),
    productId: String(variant.productId),
    sku: String(variant.sku ?? ''),
    color: {
      ...color,
      name: String(color.name ?? ''),
      hex: color.hex || getColorHex(color.name),
    },
    size: String(variant.size ?? ''),
    price: Number(variant.price) || 0,
    salePrice: variant.salePrice === '' || variant.salePrice == null || Number(variant.salePrice) <= 0
      ? null : Number(variant.salePrice),
    stock: Math.max(0, Number(variant.stock) || 0),
    isActive,
    status: isActive ? 'active' : 'inactive',
    images,
    image: images[0] ?? '',
  };
}

/**
 * Backend DTO: { id, productId, color, size, sku, price, salePrice, stock,
 * isActive, images }. The client keeps color.name/hex and legacy status/image
 * fields internally so the existing storefront remains compatible.
 */
function getStoredVariants(products = []) {
  const stored = getJSON(PRODUCT_VARIANTS_STORAGE_KEY, []);
  const productIds = new Set(products.map((item) => String(item.id ?? item._id ?? item.productId)));
  return (Array.isArray(stored) ? stored : []).filter((item) => !productIds.size || productIds.has(String(item.productId))).map(normalizeVariant);
}

/** Lưu các biến thể. */
function persistVariants(variants) {
  const normalized = variants.map(normalizeVariant);
  return writeLegacyVariants(normalized);
}

/** Thực hiện chức năng emit biến thể change. */
function emitVariantChange(variants) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('may-studio:variant-service-updated', {
        detail: variants,
      })
    );
  }
}

/** Lấy mock các biến thể for sản phẩm. */
function getMockVariantsForProduct(productId) {
  return getStoredVariants().filter(
    (item) => String(item.productId) === String(productId)
  );
}

/** Thực hiện chức năng mock get all các biến thể. */
async function mockGetAllVariants(products) {
  await wait();
  return getStoredVariants(products);
}

/** Lấy sản phẩm các biến thể. */
export async function getProductVariants(productId, product) {
  if (USE_MOCK_VARIANT_API) {
    void product;
    await wait();
    return getMockVariantsForProduct(productId);
  }
  throw new Error('API biến thể chưa được cung cấp.');
}

/** Lấy các biến thể for danh sách sản phẩm. */
export async function getVariantsForProducts(products = []) {
  if (USE_MOCK_VARIANT_API) return mockGetAllVariants(products);
  throw new Error('API biến thể chưa được cung cấp.');
}

/** Lưu sản phẩm các biến thể. */
export async function saveProductVariants(
  productId,
  nextVariants,
  products = []
) {
  const savedVariants = USE_MOCK_VARIANT_API ? getStoredVariants(products) : [];
  const existing = savedVariants.filter((item) => String(item.productId) !== String(productId));
  const errors = validateVariants(nextVariants, existing, productId);
  if (hasVariantErrors(errors)) {
    const error = new Error('Dữ liệu biến thể chưa hợp lệ.');
    error.fieldErrors = errors;
    throw error;
  }
  const normalized = nextVariants.map((item) =>
    normalizeVariant({ ...item, productId })
  );

  if (USE_MOCK_VARIANT_API) {
    await wait();
    const kept = getStoredVariants(products).filter(
      (item) => String(item.productId) !== String(productId)
    );
    const saved = [...kept, ...normalized];
    if (!persistVariants(saved))
      throw new Error('Không thể lưu dữ liệu biến thể.');
    emitVariantChange(saved);
    return clone(normalized);
  }
  throw new Error('API biến thể chưa được cung cấp.');
}

/** Tạo biến thể. */
export async function createVariant(productId, variant, products = []) {
  const current = await getProductVariants(
    productId,
    products.find((item) => String(item.id) === String(productId))
  );
  const created = normalizeVariant({
    ...variant,
    id: createVariantId(),
    productId,
  });
  await saveProductVariants(productId, [...current, created], products);
  return created;
}

/** Cập nhật biến thể. */
export async function updateVariant(
  productId,
  variantId,
  changes,
  products = []
) {
  const current = await getProductVariants(
    productId,
    products.find((item) => String(item.id) === String(productId))
  );
  const updated = current.map((item) =>
    item.id === variantId ? normalizeVariant({ ...item, ...changes }) : item
  );
  await saveProductVariants(productId, updated, products);
  return updated.find((item) => item.id === variantId);
}

/** Xóa biến thể. */
export async function deleteVariant(productId, variantId, products = []) {
  const current = await getProductVariants(
    productId,
    products.find((item) => String(item.id) === String(productId))
  );
  await saveProductVariants(
    productId,
    current.filter((item) => item.id !== variantId),
    products
  );
}

/** Thực hiện chức năng change biến thể images. */
async function changeVariantImages(
  productId,
  variantId,
  change,
  products = []
) {
  const current = await getProductVariants(
    productId,
    products.find((item) => String(item.id) === String(productId))
  );
  const updated = current.map((item) =>
    item.id === variantId
      ? normalizeVariant({ ...item, images: change(item.images) })
      : item
  );
  await saveProductVariants(productId, updated, products);
  return updated.find((item) => item.id === variantId);
}

/** Thêm biến thể hình ảnh. */
export function addVariantImage(productId, variantId, image, products = []) {
  return changeVariantImages(
    productId,
    variantId,
    (images) => [...images, image],
    products
  );
}

/** Xóa biến thể hình ảnh. */
export function removeVariantImage(
  productId,
  variantId,
  imageIndex,
  products = []
) {
  return changeVariantImages(
    productId,
    variantId,
    (images) => images.filter((_, index) => index !== imageIndex),
    products
  );
}

/** Cập nhật primary biến thể hình ảnh. */
export function setPrimaryVariantImage(
  productId,
  variantId,
  imageIndex,
  products = []
) {
  return changeVariantImages(
    productId,
    variantId,
    (images) => {
      if (imageIndex < 0 || imageIndex >= images.length) return images;
      return [
        images[imageIndex],
        ...images.filter((_, index) => index !== imageIndex),
      ];
    },
    products
  );
}
