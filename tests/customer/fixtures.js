import { handle } from '../../src/apis/mock/mockHandlers';
import { SESSION_KEY } from '../../src/contexts/authContext';
export const demo = { identifier: 'demo@shop.vn', password: 'Demo1234' };
export const address = { recipientName: 'Nguyễn An', phone: '0987654321', provinceId: 'hn', districtId: 'hoan-kiem', wardId: 'hang-bac', streetAddress: '8 Hàng Bạc', type: 'home' };
export async function signIn() {
  const response = await handle('login', demo);
  localStorage.setItem(SESSION_KEY, JSON.stringify({ token: response.accessToken, user: response.customer }));
  return response.accessToken;
}
export function mockCart() {
  const variant = { id: 'v1', productId: 'p1', stock: 2, price: 100, isActive: true };
  const line = { variantId: 'v1', productId: 'p1', quantity: 1, name: 'Áo' };
  localStorage.setItem('may-studio-product-variants', JSON.stringify([variant]));
  localStorage.setItem('may-studio-cart', JSON.stringify([line]));
  return [line];
}
