import test from 'node:test';
import assert from 'node:assert/strict';
import { resetMemoryStorage, getJSON } from './storage.js';
import { addCartItem, getCartItems, syncCart, updateCartItemQuantity, CART_STORAGE_KEY } from './cartStore.js';

test('merges cart lines by variant and clamps accumulated quantities to stock', () => {
  resetMemoryStorage();
  const item = { id: 'v1', variantId: 'v1', name: 'Áo', price: 100, stock: 5 };
  assert.equal(addCartItem(item, 3), true);
  assert.equal(addCartItem(item, 4), true);
  assert.equal(getCartItems().length, 1);
  assert.equal(getCartItems()[0].quantity, 5);
});

test('syncCart removes unsellable variants and refreshes quantity and current price', () => {
  resetMemoryStorage();
  addCartItem({ id: 'v1', variantId: 'v1', name: 'Áo', price: 100, stock: 5 }, 4);
  const messages = syncCart([{ id: 'v1', isActive: true, stock: 2, price: 140, salePrice: null }]);
  assert.equal(getCartItems()[0].quantity, 2);
  assert.equal(getCartItems()[0].price, 140);
  assert.equal(messages.length, 1);
  updateCartItemQuantity('v1', 0);
  assert.deepEqual(getCartItems(), []);
  assert.deepEqual(getJSON(CART_STORAGE_KEY, []), []);
});
