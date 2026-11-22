import test from 'node:test';
import assert from 'node:assert/strict';
import { createVariantMatrix } from './variantMatrix.js';

test('creates a six row color-size matrix and skips an existing combination', () => {
  const product = { id: 'p1', name: 'Áo' };
  const rows = createVariantMatrix(product, ['Đen', 'Trắng'], ['S', 'M', 'L'], [], { price: 100, stock: 3 });
  assert.equal(rows.length, 6);
  const withExisting = createVariantMatrix(product, ['Đen', 'Trắng'], ['S', 'M', 'L'], [{ productId: 'p1', color: 'Đen', size: 'S', sku: 'old' }], { price: 100, stock: 3 });
  assert.equal(withExisting.length, 5);
  assert.equal(new Set(rows.map((row) => row.sku.toLowerCase())).size, rows.length);
});
