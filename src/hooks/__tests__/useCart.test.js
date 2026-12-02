import { act, renderHook } from '@testing-library/react';
import useCart from '../useCart';
import useProducts from '../useProducts';
import { getCartItems, CART_STORAGE_KEY } from '@/utils/cartStore';
import {
  PRODUCT_VARIANTS_STORAGE_KEY,
  saveProductVariants,
} from '@/apis/productVariantsService';

jest.mock('../useProducts', () => ({
  __esModule: true,
  default: jest.fn(),
}));

const products = [
  { id: 'cart-product', name: 'Áo sơ mi', status: 'active', images: [] },
];
const variant = {
  id: 'cart-variant',
  productId: 'cart-product',
  color: 'Đen',
  size: 'M',
  isActive: true,
  price: 250000,
  stock: 5,
};
const item = {
  id: variant.id,
  variantId: variant.id,
  productId: variant.productId,
  name: products[0].name,
  color: 'Đen',
  size: 'M',
  quantity: 2,
  price: variant.price,
  stock: variant.stock,
};
const ready = { products, loading: false, error: null, stale: false };

beforeEach(() => {
  localStorage.setItem(PRODUCT_VARIANTS_STORAGE_KEY, JSON.stringify([variant]));
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([item]));
  useProducts.mockReturnValue(ready);
});

test('giữ sản phẩm đã thêm khi mở giỏ và khi mount lại trang giỏ hàng', () => {
  const first = renderHook(useCart);
  expect(first.result.current).toMatchObject({
    items: [item],
    count: 2,
    total: 500000,
  });
  expect(getCartItems()).toEqual([item]);
  first.unmount();
  const second = renderHook(useCart);
  expect(second.result.current.items).toEqual([item]);
});

test.each([
  { products: [], loading: true, error: null, stale: false },
  { products, loading: true, error: null, stale: false },
  {
    products: [],
    loading: false,
    error: new Error('Không tải được sản phẩm'),
    stale: false,
  },
  { products: [], loading: false, error: null, stale: true },
])('không xóa giỏ khi danh mục chưa sẵn sàng: %o', (state) => {
  useProducts.mockReturnValue(state);
  const { result } = renderHook(useCart);
  expect(result.current.items).toEqual([item]);
  expect(getCartItems()).toEqual([item]);
});

test('sau khi danh mục tải xong, cập nhật đúng giá và số lượng tồn kho', () => {
  useProducts.mockReturnValue({ ...ready, products: [], loading: true });
  const { result, rerender } = renderHook(useCart);
  expect(result.current.items).toEqual([item]);
  localStorage.setItem(
    PRODUCT_VARIANTS_STORAGE_KEY,
    JSON.stringify([{ ...variant, stock: 1, salePrice: 200000 }])
  );
  useProducts.mockReturnValue(ready);
  rerender();
  expect(result.current).toMatchObject({ count: 1, total: 200000 });
  expect(getCartItems()[0]).toMatchObject({
    quantity: 1,
    price: 200000,
    stock: 1,
  });
});

test('khi tồn kho thật thay đổi, cập nhật cả sản phẩm và thông báo trong giỏ', () => {
  const { result } = renderHook(useCart);
  act(() => saveProductVariants([{ ...variant, stock: 1 }]));
  expect(result.current).toMatchObject({ count: 1, total: 250000 });
  expect(result.current.messages).toContain(
    'Áo sơ mi được điều chỉnh còn 1 sản phẩm theo tồn kho hiện tại.'
  );
});

test.each([
  { variants: [] },
  { variants: [{ ...variant, stock: 0 }] },
  { variants: [{ ...variant, isActive: false }] },
])(
  'vẫn loại sản phẩm thực sự bị xóa, hết hàng hoặc ngừng bán: %o',
  ({ variants }) => {
    const { result } = renderHook(useCart);
    act(() => saveProductVariants(variants));
    expect(result.current.items).toEqual([]);
    expect(getCartItems()).toEqual([]);
  }
);

test('loại sản phẩm đã chuyển sang bản nháp sau khi có dữ liệu đầy đủ', () => {
  const { result, rerender } = renderHook(useCart);
  useProducts.mockReturnValue({
    ...ready,
    products: [{ ...products[0], status: 'draft' }],
  });
  rerender();
  expect(result.current.items).toEqual([]);
});
