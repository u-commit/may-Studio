import { getJSON, setJSON } from './storage.js';

export const WISHLIST_STORAGE_KEY = 'may-studio-wishlist';
export const WISHLIST_EVENT = 'may-studio:wishlist-updated';

/** Lấy danh sách yêu thích items. */
export function getWishlistItems() {
  const items = getJSON(WISHLIST_STORAGE_KEY, []);
  return Array.isArray(items) ? items : [];
}

/** Lưu danh sách yêu thích items. */
function saveWishlistItems(items) {
  if (!setJSON(WISHLIST_STORAGE_KEY, items)) return false;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(WISHLIST_EVENT, { detail: items }));
  }
  return true;
}

/** Kiểm tra wishlisted. */
export function isWishlisted(productId) {
  return getWishlistItems().some((item) => String(item.productId) === String(productId));
}

/** Bật hoặc tắt danh sách yêu thích mục. */
export function toggleWishlistItem(item) {
  const productId = String(item?.productId ?? item?.id ?? '');
  if (!productId) return false;

  const current = getWishlistItems();
  const exists = current.some((saved) => String(saved.productId) === productId);
  const next = exists
    ? current.filter((saved) => String(saved.productId) !== productId)
    : [...current, { ...item, productId }];
  return saveWishlistItems(next);
}

/** Xóa danh sách yêu thích mục. */
export function removeWishlistItem(productId) {
  return saveWishlistItems(
    getWishlistItems().filter((item) => String(item.productId) !== String(productId))
  );
}
