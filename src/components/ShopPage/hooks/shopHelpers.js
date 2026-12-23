/** Lấy shop danh mục tên. */
export function getShopCategoryName(product) {
  const category = product.category ?? product.categoryName ?? product.type;
  if (typeof category === 'string') return category;
  return category?.name ?? category?.title ?? '';
}

/** Lấy shop sản phẩm mã định danh. */
export function getShopProductId(product) {
  return String(product?.id ?? product?._id ?? product?.productId ?? '');
}

/** Lấy trạng thái hoạt động shop các biến thể. */
export function getActiveShopVariants(variants = []) {
  return variants.filter((variant) => variant.status === 'active');
}

/** Định dạng shop giá. */
export function formatShopPrice(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `${amount.toLocaleString('vi-VN')} ₫` : '—';
}

/** Lấy shop starting giá. */
export function getShopStartingPrice(variants) {
  return getSellingInfo(getActiveShopVariants(variants)).minPrice;
}
import { getSellingInfo } from '../../../utils/sellingInfo.js';

/** Thực hiện xử lý safe number. */
const safeNumber = (value) => {
  if (value == null || value === '') return '';
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : '';
};

/** Phân tích shop truy vấn. */
export function parseShopQuery(searchParams, categories = []) {
  const params = searchParams instanceof URLSearchParams ? searchParams : new URLSearchParams(searchParams);
  const requestedCategory = params.get('category') ?? 'all';
  return {
    category: requestedCategory === 'all' || categories.includes(requestedCategory) ? requestedCategory : '__missing__',
    search: String(params.get('q') ?? ''),
    sortBy: ['default', 'price-asc', 'price-desc', 'name'].includes(params.get('sort')) ? params.get('sort') : 'default',
    minPrice: safeNumber(params.get('minPrice')),
    maxPrice: safeNumber(params.get('maxPrice')),
    size: String(params.get('size') ?? ''),
  };
}

/** Tạo shop truy vấn. */
export function buildShopQuery(filters = {}) {
  const params = new URLSearchParams();
  if (filters.category && !['all', '__missing__'].includes(filters.category)) params.set('category', filters.category);
  if (filters.search?.trim()) params.set('q', filters.search.trim());
  if (filters.sortBy && filters.sortBy !== 'default') params.set('sort', filters.sortBy);
  if (filters.minPrice !== '' && filters.minPrice != null) params.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice !== '' && filters.maxPrice != null) params.set('maxPrice', String(filters.maxPrice));
  if (filters.size) params.set('size', filters.size);
  return params.toString();
}

/** Lấy visible shop danh sách sản phẩm. */
export function getVisibleShopProducts(products, variantsByProductId, filters = {}) {
  const query = String(filters.search ?? '').trim().toLocaleLowerCase('vi');
  const filtered = products.filter((product) => {
    if (product.status === 'draft' || filters.category === '__missing__') return false;
    /** Thực hiện xử lý các biến thể. */
    const variants = (variantsByProductId.get(getShopProductId(product)) ?? []).filter((variant) => variant.isActive ?? variant.status === 'active');
    const info = getSellingInfo(variants);
    if (filters.category && filters.category !== 'all' && getShopCategoryName(product) !== filters.category) return false;
    if (filters.minPrice !== '' && info.maxPrice < Number(filters.minPrice)) return false;
    if (filters.maxPrice !== '' && info.minPrice > Number(filters.maxPrice)) return false;
    if (filters.size && !variants.some((variant) => String(variant.size).toLocaleLowerCase('vi') === filters.size.toLocaleLowerCase('vi'))) return false;
    const searchable = [product.name, product.description, getShopCategoryName(product), product.manufacturer, ...variants.flatMap((variant) => [variant.sku, variant.color?.name ?? variant.color])].join(' ').toLocaleLowerCase('vi');
    return !query || searchable.includes(query);
  });
  if (filters.sortBy === 'price-asc') filtered.sort((a, b) => getShopStartingPrice(variantsByProductId.get(getShopProductId(a))) - getShopStartingPrice(variantsByProductId.get(getShopProductId(b))));
  if (filters.sortBy === 'price-desc') filtered.sort((a, b) => getShopStartingPrice(variantsByProductId.get(getShopProductId(b))) - getShopStartingPrice(variantsByProductId.get(getShopProductId(a))));
  if (filters.sortBy === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  return filtered;
}
