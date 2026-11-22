import test from 'node:test';
import assert from 'node:assert/strict';
import { getSellingInfo } from './sellingInfo.js';

test('returns zero price and stock when there are no variants', () => {
  assert.deepEqual(getSellingInfo([]), { minPrice: 0, maxPrice: 0, stock: 0, inStock: false });
});

test('only active variants contribute sale prices and positive stock', () => {
  assert.deepEqual(getSellingInfo([
    { isActive: true, price: 100, salePrice: 75, stock: 4 },
    { isActive: true, price: 200, salePrice: 0, stock: Number.NaN },
    { isActive: false, price: 1, stock: 40 },
  ]), { minPrice: 75, maxPrice: 200, stock: 4, inStock: true });
});

test('inactive variants never make a product sellable', () => {
  assert.equal(getSellingInfo([{ isActive: false, price: 100, stock: 5 }]).inStock, false);
});
