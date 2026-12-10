import test from 'node:test';
import assert from 'node:assert/strict';
import { resetMemoryStorage, setJSON, getJSON } from './storage.js';
import { addCartItem, getCartItems, CART_STORAGE_KEY } from './cartStore.js';
import {
  placeOrder,
  cancelOrder,
  getOrders,
  updateOrderStatus,
  acceptOrderByShipper,
  startDelivery,
  completeDelivery,
  getShipperOrders,
  ORDER_STORAGE_KEY,
} from './orderStore.js';
import { PRODUCT_VARIANTS_STORAGE_KEY } from '../apis/productVariantsService.js';

function setup(stock = 4) {
  resetMemoryStorage();
  setJSON(PRODUCT_VARIANTS_STORAGE_KEY, [
    {
      id: 'v1',
      productId: 'p1',
      sku: 'P1-BLACK-S',
      color: 'Đen',
      size: 'S',
      isActive: true,
      price: 100,
      salePrice: null,
      stock,
    },
  ]);
  addCartItem({ id: 'v1', variantId: 'v1', name: 'Áo', price: 100, stock }, 2);
  if (stock < 2)
    setJSON(CART_STORAGE_KEY, [
      {
        id: 'v1',
        variantId: 'v1',
        name: 'Áo',
        price: 100,
        stock: 2,
        quantity: 2,
      },
    ]);
}

test('places an order with price snapshot, exact stock reduction, and an empty cart', () => {
  setup();
  const result = placeOrder(
    { name: 'Mai', phone: '0123456789', address: 'Hà Nội', note: '' },
    { now: () => '2026-01-01T00:00:00Z', createId: () => 'order-1' }
  );
  assert.equal(result.ok, true);
  assert.equal(result.order.status, 'pending');
  assert.equal(result.order.total, 200);
  assert.equal(getJSON(PRODUCT_VARIANTS_STORAGE_KEY, [])[0].stock, 2);
  assert.deepEqual(getCartItems(), []);
  assert.equal(getOrders()[0].items[0].price, 100);
});

test('rejects an order short on stock without changing inventory or cart', () => {
  setup(1);
  const result = placeOrder({
    name: 'Mai',
    phone: '0123456789',
    address: 'Hà Nội',
  });
  assert.equal(result.ok, false);
  assert.equal(getJSON(PRODUCT_VARIANTS_STORAGE_KEY, [])[0].stock, 1);
  assert.equal(getCartItems().length, 1);
  assert.deepEqual(getJSON(ORDER_STORAGE_KEY, []), []);
});

test('cancels once and restores stock exactly once', () => {
  setup();
  const { order } = placeOrder(
    { name: 'Mai', phone: '0123456789', address: 'Hà Nội' },
    { createId: () => 'cancel-me' }
  );
  assert.equal(cancelOrder(order.id).ok, true);
  assert.equal(getJSON(PRODUCT_VARIANTS_STORAGE_KEY, [])[0].stock, 4);
  assert.equal(cancelOrder(order.id).ok, false);
});

const shipper = { id: 'SP-0217', name: 'Nam' };
const proof = { image: 'data:image/png;base64,aGVsbG8=', location: null };
function confirmedOrder(paymentMethod = 'cod') {
  setup();
  const { order } = placeOrder({
    name: 'Mai',
    phone: '0123456789',
    address: 'Hà Nội',
    paymentMethod,
  });
  assert.equal(
    updateOrderStatus(order.id, 'confirmed', {
      paymentReceived: paymentMethod === 'sepay',
    }).ok,
    true
  );
  return order.id;
}

test('shipper flow requires ownership and proof; admin cannot bypass transitions', () => {
  const id = confirmedOrder();
  assert.equal(getShipperOrders(shipper.id).length, 1);
  for (const status of ['assigned', 'shipping', 'done'])
    assert.equal(updateOrderStatus(id, status).ok, false);
  assert.equal(startDelivery(id, shipper.id).ok, false);
  assert.equal(acceptOrderByShipper(id, shipper).order.status, 'assigned');
  assert.equal(
    acceptOrderByShipper(id, { id: 'other', name: 'Khác' }).error,
    'Đơn đã có shipper nhận.'
  );
  assert.equal(startDelivery(id, 'other').ok, false);
  assert.equal(completeDelivery(id, shipper.id, proof).ok, false);
  assert.equal(startDelivery(id, shipper.id).order.status, 'shipping');
  assert.equal(completeDelivery(id, 'other', proof).ok, false);
  assert.equal(
    completeDelivery(id, shipper.id, {}).error,
    'Cần chụp ảnh xác nhận giao hàng trước khi hoàn tất.'
  );
  assert.equal(getOrders()[0].status, 'shipping');
  const result = completeDelivery(id, shipper.id, {
    ...proof,
    uploadedBy: 'other',
  });
  assert.equal(result.order.status, 'done');
  assert.equal(result.order.deliveryProof.uploadedBy, shipper.id);
  assert.deepEqual(
    result.order.timeline.map((item) => item.status),
    ['pending', 'confirmed', 'assigned', 'shipping', 'done']
  );
  assert.equal(cancelOrder(id).ok, false);
});

test('assigned cancellation restores stock once and preserves shipper history', () => {
  const id = confirmedOrder();
  acceptOrderByShipper(id, shipper);
  assert.equal(cancelOrder(id).order.timeline.at(-1).status, 'cancelled');
  assert.equal(getJSON(PRODUCT_VARIANTS_STORAGE_KEY, [])[0].stock, 4);
  assert.equal(cancelOrder(id).ok, false);
});

test('legacy orders without timeline remain readable and can be assigned', () => {
  resetMemoryStorage();
  setJSON(ORDER_STORAGE_KEY, [{ id: 'legacy', status: 'confirmed' }]);
  assert.equal(getOrders()[0].timeline, undefined);
  assert.equal(
    acceptOrderByShipper('legacy', shipper).order.timeline.length,
    1
  );
});

test('unpaid SePay cannot be completed; paid SePay can', () => {
  const id = confirmedOrder('sepay');
  acceptOrderByShipper(id, shipper);
  startDelivery(id, shipper.id);
  const paid = getOrders();
  setJSON(
    ORDER_STORAGE_KEY,
    paid.map((order) => ({ ...order, paymentStatus: 'pending' }))
  );
  assert.equal(completeDelivery(id, shipper.id, proof).ok, false);
  setJSON(ORDER_STORAGE_KEY, paid);
  assert.equal(completeDelivery(id, shipper.id, proof).ok, true);
});

test('failed proof write preserves shipping order and inventory', () => {
  const id = confirmedOrder();
  acceptOrderByShipper(id, shipper);
  startDelivery(id, shipper.id);
  const previous = new Map([[ORDER_STORAGE_KEY, JSON.stringify(getOrders())]]);
  globalThis.window = {
    localStorage: {
      getItem: (key) => previous.get(key) ?? null,
      setItem: () => {
        throw new Error('quota');
      },
    },
  };
  try {
    assert.equal(
      completeDelivery(id, shipper.id, proof).error,
      'Không đủ bộ nhớ để lưu ảnh, hãy thử ảnh nhỏ hơn.'
    );
    assert.equal(getOrders()[0].status, 'shipping');
    assert.equal(getOrders()[0].deliveryProof, undefined);
  } finally {
    delete globalThis.window;
  }
  assert.equal(getJSON(PRODUCT_VARIANTS_STORAGE_KEY, [])[0].stock, 2);
});
