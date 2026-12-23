import { getJSON, setJSON } from './storage.js';
import { CART_EVENT, CART_STORAGE_KEY, getCartItems } from './cartStore.js';
import {
  PRODUCT_VARIANTS_EVENT,
  PRODUCT_VARIANTS_STORAGE_KEY,
} from '../apis/productVariantsService.js';

export const ORDER_STORAGE_KEY = 'may-studio-orders';
export const ORDER_EVENT = 'may-studio:orders-updated';
// TODO(server): thay lưu trữ và đổi trạng thái bằng API; dữ liệu chỉ chia sẻ trong cùng một trình duyệt.
const transitions = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['assigned', 'cancelled'],
  assigned: ['shipping', 'cancelled'],
  shipping: ['done', 'cancelled'],
  done: [],
  cancelled: [],
};
/** Thực hiện xử lý timeline. */
const timeline = (order, status, by, at = new Date().toISOString()) => [
  ...(Array.isArray(order.timeline) ? order.timeline : []),
  { status, at, by },
];
/** Thực hiện xử lý emit. */
const emit = (name, detail) => {
  if (typeof window !== 'undefined')
    window.dispatchEvent(new CustomEvent(name, { detail }));
};
/** Thực hiện xử lý valid khách hàng. */
const validCustomer = (customer) =>
  Boolean(
    String(customer?.name ?? '').trim() &&
    String(customer?.address ?? '').trim() &&
    /^[0-9+() .-]{8,20}$/.test(String(customer?.phone ?? '').trim())
  );

/** Lấy danh sách đơn hàng. */
export function getOrders() {
  const orders = getJSON(ORDER_STORAGE_KEY, []);
  return Array.isArray(orders) ? orders : [];
}

/** Thực hiện chức năng place đơn hàng. */
export function placeOrder(
  customer,
  {
    now = () => new Date().toISOString(),
    createId = () =>
      `DH-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    products = [],
    shippingAddressSnapshot,
  } = {}
) {
  const cart = [
    ...getCartItems()
      .reduce((grouped, item) => {
        const key = String(item.variantId ?? item.id);
        const previous = grouped.get(key);
        grouped.set(
          key,
          previous
            ? {
                ...previous,
                quantity: Number(previous.quantity) + Number(item.quantity),
              }
            : item
        );
        return grouped;
      }, new Map())
      .values(),
  ];
  if (!cart.length) return { ok: false, error: 'Giỏ hàng đang trống.' };
  if (!validCustomer(customer))
    return {
      ok: false,
      error: 'Vui lòng nhập họ tên, số điện thoại và địa chỉ hợp lệ.',
    };
  const variants = getJSON(PRODUCT_VARIANTS_STORAGE_KEY, []);
  const byId = new Map(
    variants.map((variant) => [String(variant.id), variant])
  );
  const productById = new Map(
    products.map((product) => [String(product.id ?? product._id), product])
  );
  const lines = [];
  for (const item of cart) {
    const variant = byId.get(String(item.variantId ?? item.id));
    if (!variant || !(variant.isActive ?? variant.status === 'active'))
      return { ok: false, error: `${item.name}: biến thể không còn được bán.` };
    if (productById.get(String(variant.productId))?.status === 'draft')
      return {
        ok: false,
        error: `${item.name}: sản phẩm đang ở trạng thái bản nháp.`,
      };
    const stock = Math.max(0, Number(variant.stock) || 0);
    if (stock < Number(item.quantity))
      return { ok: false, error: `${item.name}: số lượng tồn kho không đủ.` };
    const price =
      Number(variant.salePrice) > 0
        ? Number(variant.salePrice)
        : Number(variant.price) || 0;
    lines.push({ item, variant, price });
  }
  const nextVariants = variants.map((variant) => {
    const line = lines.find(
      ({ variant: item }) => String(item.id) === String(variant.id)
    );
    return line
      ? {
          ...variant,
          stock: Math.max(
            0,
            Number(variant.stock) - Number(line.item.quantity)
          ),
        }
      : variant;
  });
  const orderItems = lines.map(({ item, variant, price }) => ({
    variantId: String(variant.id),
    productId: String(variant.productId),
    name: item.name,
    image: item.image,
    sku: variant.sku,
    color:
      typeof variant.color === 'string' ? variant.color : variant.color?.name,
    size: variant.size,
    price,
    quantity: Number(item.quantity),
  }));
  const order = {
    id: createId(),
    createdAt: now(),
    status: 'pending',
    paymentMethod: customer.paymentMethod || 'cod',
    customer: {
      ...customer,
      name: String(customer.name).trim(),
      phone: String(customer.phone).trim(),
      address: String(customer.address).trim(),
    },
    items: orderItems,
    total: orderItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    ),
  };
  if (shippingAddressSnapshot)
    order.shippingAddressSnapshot = { ...shippingAddressSnapshot };
  order.timeline = [
    {
      status: 'pending',
      at: order.createdAt,
      by: customer.userId || 'customer',
    },
  ];
  if (order.paymentMethod === 'sepay') order.paymentStatus = 'pending';
  const oldVariantData = variants;
  const orders = getOrders();
  const oldCart = getCartItems();
  if (!setJSON(PRODUCT_VARIANTS_STORAGE_KEY, nextVariants))
    return { ok: false, error: 'Không thể cập nhật tồn kho.' };
  if (
    !setJSON(ORDER_STORAGE_KEY, [order, ...orders]) ||
    !setJSON(CART_STORAGE_KEY, [])
  ) {
    setJSON(PRODUCT_VARIANTS_STORAGE_KEY, oldVariantData);
    setJSON(ORDER_STORAGE_KEY, orders);
    setJSON(CART_STORAGE_KEY, oldCart);
    return {
      ok: false,
      error: 'Không thể lưu đơn hàng. Giỏ hàng và tồn kho được giữ nguyên.',
    };
  }
  // TODO(server): transaction trừ kho, kiểm tra lại giá phía server và chống bán vượt tồn kho giữa nhiều người dùng.
  emit(PRODUCT_VARIANTS_EVENT, nextVariants);
  emit(CART_EVENT, []);
  emit(ORDER_EVENT, [order, ...orders]);
  return { ok: true, order };
}

/** Cập nhật đơn hàng trạng thái. */
export function updateOrderStatus(
  orderId,
  status,
  { paymentReceived = false } = {}
) {
  const orders = getOrders();
  const order = orders.find((item) => String(item.id) === String(orderId));
  if (
    !order ||
    !transitions[order.status]?.includes(status) ||
    status !== 'confirmed'
  )
    return { ok: false, error: 'Trạng thái đơn hàng không hợp lệ.' };
  if (
    paymentReceived &&
    (order.paymentMethod !== 'sepay' ||
      order.status !== 'pending' ||
      status !== 'confirmed' ||
      order.paymentStatus === 'paid')
  )
    return {
      ok: false,
      error: 'Không thể xác nhận thanh toán cho đơn hàng này.',
    };
  if (
    order.paymentMethod === 'sepay' &&
    status === 'confirmed' &&
    order.paymentStatus !== 'paid' &&
    !paymentReceived
  )
    return {
      ok: false,
      error: 'Vui lòng kiểm tra và xác nhận đã nhận đủ tiền chuyển khoản.',
    };
  // TODO(server): xác nhận tiền phải đến từ webhook đã xác thực; bản local chỉ ghi nhận xác nhận thủ công của admin.
  const payment = paymentReceived
    ? {
        paymentStatus: 'paid',
        paymentConfirmedAt: new Date().toISOString(),
        paymentConfirmationMethod: 'manual',
      }
    : {};
  const next = orders.map((item) =>
    item.id === order.id
      ? {
          ...item,
          status,
          ...payment,
          timeline: timeline(item, status, 'admin'),
        }
      : item
  );
  if (!setJSON(ORDER_STORAGE_KEY, next))
    return { ok: false, error: 'Không thể lưu trạng thái đơn hàng.' };
  emit(ORDER_EVENT, next);
  return { ok: true, order: next.find((item) => item.id === order.id) };
}

/** Thực hiện chức năng cancel đơn hàng. */
export function cancelOrder(orderId) {
  const orders = getOrders();
  const order = orders.find((item) => String(item.id) === String(orderId));
  if (!order || !transitions[order.status]?.includes('cancelled'))
    return { ok: false, error: 'Không thể hủy đơn hàng này.' };
  const variants = getJSON(PRODUCT_VARIANTS_STORAGE_KEY, []);
  const missing = order.items.find(
    (item) =>
      !variants.some((variant) => String(variant.id) === String(item.variantId))
  );
  if (missing)
    return {
      ok: false,
      error: `${missing.name}: không thể hoàn tồn kho vì biến thể không còn tồn tại.`,
    };
  const nextVariants = variants.map((variant) => {
    const line = order.items.find(
      (item) => String(item.variantId) === String(variant.id)
    );
    return line
      ? { ...variant, stock: (Number(variant.stock) || 0) + line.quantity }
      : variant;
  });
  const nextOrders = orders.map((item) =>
    item.id === order.id
      ? {
          ...item,
          status: 'cancelled',
          timeline: timeline(item, 'cancelled', 'admin'),
        }
      : item
  );
  if (!setJSON(PRODUCT_VARIANTS_STORAGE_KEY, nextVariants))
    return { ok: false, error: 'Không thể hoàn lại tồn kho.' };
  if (!setJSON(ORDER_STORAGE_KEY, nextOrders)) {
    setJSON(PRODUCT_VARIANTS_STORAGE_KEY, variants);
    return { ok: false, error: 'Không thể lưu đơn hàng.' };
  }
  emit(PRODUCT_VARIANTS_EVENT, nextVariants);
  emit(ORDER_EVENT, nextOrders);
  return { ok: true, order: nextOrders.find((item) => item.id === order.id) };
}

/** Lấy shipper danh sách đơn hàng. */
export function getShipperOrders(shipperId) {
  return getOrders().filter(
    (order) =>
      (order.status === 'confirmed' && !order.shipper) ||
      (shipperId && String(order.shipper?.id) === String(shipperId))
  );
}

/** Lưu shipper đơn hàng. */
function saveShipperOrder(
  orders,
  order,
  changes,
  by,
  error = 'Không thể lưu trạng thái đơn hàng.'
) {
  const updated = {
    ...order,
    ...changes,
    timeline: timeline(order, changes.status, by),
  };
  const next = orders.map((item) => (item.id === order.id ? updated : item));
  if (!setJSON(ORDER_STORAGE_KEY, next)) return { ok: false, error };
  emit(ORDER_EVENT, next);
  return { ok: true, order: updated };
}

/** Thực hiện chức năng accept đơn hàng by shipper. */
export function acceptOrderByShipper(orderId, shipper) {
  // TODO(server): cần khóa phía server để hai shipper không nhận cùng một đơn giữa các thiết bị/tab.
  // TODO(server): xác thực shipper và phân quyền mọi thao tác bằng phiên đăng nhập phía server.
  const orders = getOrders();
  const order = orders.find((item) => String(item.id) === String(orderId));
  if (order?.shipper) return { ok: false, error: 'Đơn đã có shipper nhận.' };
  if (!order || order.status !== 'confirmed')
    return { ok: false, error: 'Trạng thái đơn hàng không hợp lệ.' };
  if (!shipper?.id || !String(shipper.name || '').trim())
    return { ok: false, error: 'Thông tin shipper không hợp lệ.' };
  return saveShipperOrder(
    orders,
    order,
    {
      status: 'assigned',
      shipper: {
        id: shipper.id,
        name: shipper.name,
        code: shipper.code || shipper.id,
        acceptedAt: new Date().toISOString(),
      },
    },
    shipper.id
  );
}

/** Thực hiện chức năng owned đơn hàng. */
function ownedOrder(orderId, shipperId, status) {
  const orders = getOrders();
  const order = orders.find((item) => String(item.id) === String(orderId));
  if (
    !shipperId ||
    !order?.shipper?.id ||
    String(order.shipper.id) !== String(shipperId)
  )
    return {
      ok: false,
      error: 'Chỉ shipper đã nhận đơn mới được cập nhật giao hàng.',
    };
  if (order.status !== status)
    return { ok: false, error: 'Trạng thái đơn hàng không hợp lệ.' };
  return { ok: true, orders, order };
}

/** Thực hiện chức năng start giao hàng. */
export function startDelivery(orderId, shipperId) {
  const result = ownedOrder(orderId, shipperId, 'assigned');
  if (!result.ok) return result;
  return saveShipperOrder(
    result.orders,
    result.order,
    { status: 'shipping' },
    shipperId
  );
}

/** Thực hiện chức năng complete giao hàng. */
export function completeDelivery(orderId, shipperId, proof) {
  const result = ownedOrder(orderId, shipperId, 'shipping');
  if (!result.ok) return result;
  if (!proof?.image)
    return {
      ok: false,
      error: 'Cần chụp ảnh xác nhận giao hàng trước khi hoàn tất.',
    };
  if (
    typeof proof.image !== 'string' ||
    !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(proof.image) ||
    proof.image.length > 512 * 1024
  )
    return {
      ok: false,
      error: 'Ảnh xác nhận không hợp lệ hoặc vượt quá 512 KB.',
    };
  if (
    result.order.paymentMethod === 'sepay' &&
    result.order.paymentStatus !== 'paid'
  )
    return { ok: false, error: 'Đơn SePay chưa được xác nhận thanh toán.' };
  // TODO(server): tải ảnh lên object storage, chỉ lưu URL; xác minh thời gian/vị trí tại máy chủ.
  const location =
    proof.location &&
    ['lat', 'lng', 'accuracy'].every((key) =>
      Number.isFinite(proof.location[key])
    )
      ? {
          lat: proof.location.lat,
          lng: proof.location.lng,
          accuracy: proof.location.accuracy,
        }
      : null;
  const deliveryProof = {
    image: proof.image,
    takenAt:
      proof.takenAt && Number.isFinite(Date.parse(proof.takenAt))
        ? proof.takenAt
        : new Date().toISOString(),
    location,
    uploadedBy: shipperId,
  };
  return saveShipperOrder(
    result.orders,
    result.order,
    { status: 'done', deliveryProof },
    shipperId,
    'Không đủ bộ nhớ để lưu ảnh, hãy thử ảnh nhỏ hơn.'
  );
}
