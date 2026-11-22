import test from 'node:test';
import assert from 'node:assert/strict';
import { buildShopQuery, getVisibleShopProducts, parseShopQuery } from './shopHelpers.js';

test('round-trips shop filters through URL query and defaults invalid parameters safely', () => {
  const filters = { category: 'Áo', search: 'linen', sortBy: 'price-asc', minPrice: 100, maxPrice: 500, size: 'M' };
  const parsed = parseShopQuery(new URLSearchParams(buildShopQuery(filters)), ['Áo']);
  assert.deepEqual(parsed, filters);
  assert.equal(parseShopQuery(new URLSearchParams('sort=wrong&minPrice=wat'), ['Áo']).sortBy, 'default');
  assert.equal(parseShopQuery(new URLSearchParams('category=Váy'), ['Áo']).category, '__missing__');
});

test('filters drafts, inactive variants, category, price, size and variant text', () => {
  const products = [{ id: 'p1', name: 'Linen', description: '', category: 'Áo', manufacturer: 'Mây', status: 'active' }, { id: 'p2', name: 'Draft Linen', category: 'Áo', status: 'draft' }];
  const variants = new Map([['p1', [{ id: 'v1', isActive: true, stock: 2, price: 500, salePrice: null, sku: 'LINEN-001', color: { name: 'Đen' }, size: 'M' }, { id: 'v2', isActive: false, stock: 99, price: 10, color: { name: 'Đỏ' }, size: 'S' }]]]);
  assert.deepEqual(getVisibleShopProducts(products, variants, { category: 'Áo', search: 'linen-001', minPrice: 400, maxPrice: 600, size: 'M' }).map((item) => item.id), ['p1']);
  assert.deepEqual(getVisibleShopProducts(products, variants, { category: '__missing__' }), []);
});
