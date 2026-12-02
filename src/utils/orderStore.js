import { getJSON, setJSON } from './storage.js';
import { CART_EVENT, CART_STORAGE_KEY, getCartItems } from './cartStore.js';
import { PRODUCT_VARIANTS_EVENT, PRODUCT_VARIANTS_STORAGE_KEY } from '../apis/productVariantsService.js';

export const ORDER_STORAGE_KEY = 'may-studio-orders';
export const ORDER_EVENT = 'may-studio:orders-updated';
// TODO(server): thay lưu trữ và đổi trạng thái bằng API; dữ liệu chỉ chia sẻ trong cùng một trình duyệt.
const transitions = { pending: ['confirmed', 'cancelled'], confirmed: ['shipping', 'cancelled'], shipping: ['done', 'cancelled'], done: [], cancelled: [] };
const emit = (name, detail) => { if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(name, { detail })); };
const validCustomer = (customer) => Boolean(String(customer?.name ?? '').trim() && String(customer?.address ?? '').trim() && /^[0-9+() .-]{8,20}$/.test(String(customer?.phone ?? '').trim()));

export function getOrders() {
  const orders = getJSON(ORDER_STORAGE_KEY, []);
  return Array.isArray(orders) ? orders : [];
}

export function placeOrder(customer, { now = () => new Date().toISOString(), createId = () => `DH-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, products = [], shippingAddressSnapshot } = {}) {
  const cart = [...getCartItems().reduce((grouped, item) => {
    const key = String(item.variantId ?? item.id);
    const previous = grouped.get(key);
    grouped.set(key, previous ? { ...previous, quantity: Number(previous.quantity) + Number(item.quantity) } : item);
    return grouped;
  }, new Map()).values()];
  if (!cart.length) return { ok: false, error: 'Giỏ hàng đang trống.' };
  if (!validCustomer(customer)) return { ok: false, error: 'Vui lòng nhập họ tên, số điện thoại và địa chỉ hợp lệ.' };
  const variants = getJSON(PRODUCT_VARIANTS_STORAGE_KEY, []);
  const byId = new Map(variants.map((variant) => [String(variant.id), variant]));
  const productById = new Map(products.map((product) => [String(product.id ?? product._id), product]));
  const lines = [];
  for (const item of cart) {
    const variant = byId.get(String(item.variantId ?? item.id));
    if (!variant || !(variant.isActive ?? variant.status === 'active')) return { ok: false, error: `${item.name}: biến thể không còn được bán.` };
    if (productById.get(String(variant.productId))?.status === 'draft') return { ok: false, error: `${item.name}: sản phẩm đang ở trạng thái bản nháp.` };
    const stock = Math.max(0, Number(variant.stock) || 0);
    if (stock < Number(item.quantity)) return { ok: false, error: `${item.name}: số lượng tồn kho không đủ.` };
    const price = Number(variant.salePrice) > 0 ? Number(variant.salePrice) : Number(variant.price) || 0;
    lines.push({ item, variant, price });
  }
  const nextVariants = variants.map((variant) => {
    const line = lines.find(({ variant: item }) => String(item.id) === String(variant.id));
    return line ? { ...variant, stock: Math.max(0, Number(variant.stock) - Number(line.item.quantity)) } : variant;
  });
  const orderItems = lines.map(({ item, variant, price }) => ({ variantId: String(variant.id), productId: String(variant.productId), name: item.name, image: item.image, sku: variant.sku, color: typeof variant.color === 'string' ? variant.color : variant.color?.name, size: variant.size, price, quantity: Number(item.quantity) }));
  const order = { id: createId(), createdAt: now(), status: 'pending', paymentMethod: customer.paymentMethod || 'cod', customer: { ...customer, name: String(customer.name).trim(), phone: String(customer.phone).trim(), address: String(customer.address).trim() }, items: orderItems, total: orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0) };
  if (shippingAddressSnapshot) order.shippingAddressSnapshot = { ...shippingAddressSnapshot };
  if (order.paymentMethod === 'sepay') order.paymentStatus = 'pending';
  const oldVariantData = variants;
  const orders = getOrders();
  const oldCart = getCartItems();
  if (!setJSON(PRODUCT_VARIANTS_STORAGE_KEY, nextVariants)) return { ok: false, error: 'Không thể cập nhật tồn kho.' };
  if (!setJSON(ORDER_STORAGE_KEY, [order, ...orders]) || !setJSON(CART_STORAGE_KEY, [])) {
    setJSON(PRODUCT_VARIANTS_STORAGE_KEY, oldVariantData);
    setJSON(ORDER_STORAGE_KEY, orders);
    setJSON(CART_STORAGE_KEY, oldCart);
    return { ok: false, error: 'Không thể lưu đơn hàng. Giỏ hàng và tồn kho được giữ nguyên.' };
  }
  // TODO(server): transaction trừ kho, kiểm tra lại giá phía server và chống bán vượt tồn kho giữa nhiều người dùng.
  emit(PRODUCT_VARIANTS_EVENT, nextVariants);
  emit(CART_EVENT, []);
  emit(ORDER_EVENT, [order, ...orders]);
  return { ok: true, order };
}

export function updateOrderStatus(orderId, status, { paymentReceived = false } = {}) {
  const orders = getOrders();
  const order = orders.find((item) => String(item.id) === String(orderId));
  if (!order || !transitions[order.status]?.includes(status) || status === 'cancelled') return { ok: false, error: 'Trạng thái đơn hàng không hợp lệ.' };
  if (paymentReceived && (order.paymentMethod !== 'sepay' || order.status !== 'pending' || status !== 'confirmed' || order.paymentStatus === 'paid')) return { ok: false, error: 'Không thể xác nhận thanh toán cho đơn hàng này.' };
  if (order.paymentMethod === 'sepay' && status === 'confirmed' && order.paymentStatus !== 'paid' && !paymentReceived) return { ok: false, error: 'Vui lòng kiểm tra và xác nhận đã nhận đủ tiền chuyển khoản.' };
  // TODO(server): xác nhận tiền phải đến từ webhook đã xác thực; bản local chỉ ghi nhận xác nhận thủ công của admin.
  const payment = paymentReceived ? { paymentStatus: 'paid', paymentConfirmedAt: new Date().toISOString(), paymentConfirmationMethod: 'manual' } : {};
  const next = orders.map((item) => item.id === order.id ? { ...item, status, ...payment } : item);
  if (!setJSON(ORDER_STORAGE_KEY, next)) return { ok: false, error: 'Không thể lưu trạng thái đơn hàng.' };
  emit(ORDER_EVENT, next);
  return { ok: true, order: next.find((item) => item.id === order.id) };
}

export function cancelOrder(orderId) {
  const orders = getOrders();
  const order = orders.find((item) => String(item.id) === String(orderId));
  if (!order || !['pending', 'confirmed', 'shipping'].includes(order.status)) return { ok: false, error: 'Không thể hủy đơn hàng này.' };
  const variants = getJSON(PRODUCT_VARIANTS_STORAGE_KEY, []);
  const missing = order.items.find((item) => !variants.some((variant) => String(variant.id) === String(item.variantId)));
  if (missing) return { ok: false, error: `${missing.name}: không thể hoàn tồn kho vì biến thể không còn tồn tại.` };
  const nextVariants = variants.map((variant) => {
    const line = order.items.find((item) => String(item.variantId) === String(variant.id));
    return line ? { ...variant, stock: (Number(variant.stock) || 0) + line.quantity } : variant;
  });
  const nextOrders = orders.map((item) => item.id === order.id ? { ...item, status: 'cancelled' } : item);
  if (!setJSON(PRODUCT_VARIANTS_STORAGE_KEY, nextVariants)) return { ok: false, error: 'Không thể hoàn lại tồn kho.' };
  if (!setJSON(ORDER_STORAGE_KEY, nextOrders)) { setJSON(PRODUCT_VARIANTS_STORAGE_KEY, variants); return { ok: false, error: 'Không thể lưu đơn hàng.' }; }
  emit(PRODUCT_VARIANTS_EVENT, nextVariants);
  emit(ORDER_EVENT, nextOrders);
  return { ok: true, order: nextOrders.find((item) => item.id === order.id) };
}
