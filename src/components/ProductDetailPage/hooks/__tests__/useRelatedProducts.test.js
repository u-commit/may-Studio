import { renderHook } from '@testing-library/react';
import useRelatedProducts from '../useRelatedProducts';

test('ưu tiên cùng danh mục, loại bản trùng và giới hạn tám sản phẩm', () => {
  const product = { id: 'current', category: 'Áo' };
  const same = { id: 'same', category: 'Áo' };
  const products = [
    product,
    { id: 'other', category: 'Quần' },
    same,
    { ...same },
    ...Array.from({ length: 10 }, (_, index) => ({
      id: `p-${index}`,
      category: 'Quần',
    })),
  ];
  const { result } = renderHook(() => useRelatedProducts(product, products));
  const ids = result.current.relatedProducts.map((item) => item.id);
  expect(ids).toHaveLength(8);
  expect(ids.slice(0, 2)).toEqual(['same', 'other']);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids).not.toContain('current');
});
