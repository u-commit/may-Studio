import test from 'node:test';
import assert from 'node:assert/strict';
import { resetMemoryStorage, setJSON, getJSON } from './storage.js';
import { addCartItem, getCartItems, CART_STORAGE_KEY } from './cartStore.js';
import { placeOrder, cancelOrder, getOrders, ORDER_STORAGE_KEY } from './orderStore.js';
import { PRODUCT_VARIANTS_STORAGE_KEY } from '../apis/productVariantsService.js';

function setup(stock = 4) {
  resetMemoryStorage();
  setJSON(PRODUCT_VARIANTS_STORAGE_KEY, [{ id: 'v1', productId: 'p1', sku: 'P1-BLACK-S', color: 'Đen', size: 'S', isActive: true, price: 100, salePrice: null, stock }]);
  addCartItem({ id: 'v1', variantId: 'v1', name: 'Áo', price: 100, stock }, 2);
  if (stock < 2) setJSON(CART_STORAGE_KEY, [{ id: 'v1', variantId: 'v1', name: 'Áo', price: 100, stock: 2, quantity: 2 }]);
}

test('places an order with price snapshot, exact stock reduction, and an empty cart', () => {
  setup();
  const result = placeOrder({ name: 'Mai', phone: '0123456789', address: 'Hà Nội', note: '' }, { now: () => '2026-01-01T00:00:00Z', createId: () => 'order-1' });
  assert.equal(result.ok, true);
  assert.equal(result.order.status, 'pending');
  assert.equal(result.order.total, 200);
  assert.equal(getJSON(PRODUCT_VARIANTS_STORAGE_KEY, [])[0].stock, 2);
  assert.deepEqual(getCartItems(), []);
  assert.equal(getOrders()[0].items[0].price, 100);
});

test('rejects an order short on stock without changing inventory or cart', () => {
  setup(1);
  const result = placeOrder({ name: 'Mai', phone: '0123456789', address: 'Hà Nội' });
  assert.equal(result.ok, false);
  assert.equal(getJSON(PRODUCT_VARIANTS_STORAGE_KEY, [])[0].stock, 1);
  assert.equal(getCartItems().length, 1);
  assert.deepEqual(getJSON(ORDER_STORAGE_KEY, []), []);
});

test('cancels once and restores stock exactly once', () => {
  setup();
  const { order } = placeOrder({ name: 'Mai', phone: '0123456789', address: 'Hà Nội' }, { createId: () => 'cancel-me' });
  assert.equal(cancelOrder(order.id).ok, true);
  assert.equal(getJSON(PRODUCT_VARIANTS_STORAGE_KEY, [])[0].stock, 4);
  assert.equal(cancelOrder(order.id).ok, false);
});
