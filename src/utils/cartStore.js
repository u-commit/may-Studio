import { getJSON, setJSON } from './storage.js';

export const CART_STORAGE_KEY = 'may-studio-cart';
export const CART_EVENT = 'may-studio:cart-updated';
// TODO(server): replace the local cart adapter with persistent server cart operations when available.

/** Lấy giỏ hàng items. */
export function getCartItems() {
  const items = getJSON(CART_STORAGE_KEY, []);
  return Array.isArray(items) ? items : [];
}

/** Lưu giỏ hàng items. */
function saveCartItems(items) {
  if (!setJSON(CART_STORAGE_KEY, items)) return false;
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: items }));
  return true;
}

/** Xóa giỏ hàng. */
export function clearCart() { return saveCartItems([]); }

/** Thực hiện chức năng positive tồn kho. */
function positiveStock(value) {
  const stock = Number(value);
  return Number.isFinite(stock) && stock > 0 ? Math.floor(stock) : 0;
}

/** Thêm giỏ hàng mục. */
export function addCartItem(item, quantity = 1) {
  const stock = positiveStock(item.stock);
  if (!item.variantId || stock < 1) return false;
  const amount = Math.min(stock, Math.max(1, Math.floor(Number(quantity) || 1)));
  const current = getCartItems();
  const existing = current.find((cartItem) => String(cartItem.variantId ?? cartItem.id) === String(item.variantId));
  const next = existing
    ? current.map((cartItem) => String(cartItem.variantId ?? cartItem.id) === String(item.variantId)
        ? { ...cartItem, ...item, stock, quantity: Math.min(stock, positiveStock(cartItem.quantity) + amount) }
        : cartItem)
    : [...current, { ...item, id: String(item.variantId), stock, quantity: amount }];
  return saveCartItems(next);
}

/** Cập nhật giỏ hàng mục số lượng. */
export function updateCartItemQuantity(id, quantity) {
  const next = getCartItems().map((item) => String(item.id) === String(id)
    ? { ...item, quantity: Math.min(positiveStock(item.stock), Math.max(0, Math.floor(Number(quantity) || 0))) }
    : item).filter((item) => item.quantity > 0);
  return saveCartItems(next);
}

/** Xóa giỏ hàng mục. */
export function removeCartItem(id) {
  return saveCartItems(getCartItems().filter((item) => String(item.id) !== String(id)));
}

/** Đồng bộ giỏ hàng. */
export function syncCart(allVariants = []) {
  const byId = new Map((Array.isArray(allVariants) ? allVariants : []).map((variant) => [String(variant.id), variant]));
  const messages = [];
  let changed = false;
  const next = getCartItems().flatMap((item) => {
    const variant = byId.get(String(item.variantId ?? item.id));
    if (!variant || variant.productStatus === 'draft' || !(variant.isActive ?? variant.status === 'active') || positiveStock(variant.stock) < 1) {
      messages.push(`${item.name ?? 'Sản phẩm'} đã ngừng bán hoặc hết hàng và được xóa khỏi giỏ.`);
      changed = true;
      return [];
    }
    const stock = positiveStock(variant.stock);
    const price = Number(variant.salePrice) > 0 ? Number(variant.salePrice) : Number(variant.price) || 0;
    const quantity = Math.min(positiveStock(item.quantity), stock);
    if (quantity !== item.quantity) messages.push(`${item.name ?? 'Sản phẩm'} được điều chỉnh còn ${quantity} sản phẩm theo tồn kho hiện tại.`);
    const updated = { ...item, quantity, stock, price };
    if (quantity !== item.quantity || stock !== item.stock || price !== item.price) changed = true;
    return [updated];
  });
  if (changed) saveCartItems(next);
  return messages;
}
