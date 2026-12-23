import { createHash } from 'node:crypto';
import { normalizeProductList } from '../../src/components/AdminPage/productAdapter.js';
import { asVnd } from '../src/db.js';

// Bản chụp INITIAL_PRODUCTS để script Node không phải nạp React và các alias của Vite.
const samples = [
  ['SP-001', 'Áo sơ mi linen An Nhiên', 'Chất linen mềm, thoáng mát, phù hợp mặc hằng ngày.', 'Áo', 'MÂY Atelier', 'Trắng kem', 350],
  ['SP-002', 'Váy midi Hoa Nắng', 'Dáng midi nữ tính với chất vải nhẹ và rủ tự nhiên.', 'Váy', 'MÂY Atelier', 'Vàng bơ', 490],
  ['SP-003', 'Áo cardigan Sương Mai', 'Cardigan mềm nhẹ cho những ngày thời tiết dịu mát.', 'Áo', 'Nhà Mây', 'Xanh sage', 420],
];

/** Thực hiện chức năng sample danh sách sản phẩm. */
export function sampleProducts() {
  return samples.map(([id, name, description, category, manufacturer, color, price]) => ({
    id, name, description, category, manufacturer, color, price, status: 'active', images: [],
    size: ['S', 'M', 'L'].map(name => ({ name, amount: 10 })),
  }));
}

/** Chuyển đổi danh sách sản phẩm. */
export function mapProducts(data) {
  const products = normalizeProductList(data);
  if (!products.length || (data.total != null && Number(data.total) !== products.length)) {
    throw new Error('Danh sách sản phẩm chưa đầy đủ.');
  }
  return products.map(p => {
    const price = asVnd(Math.round(Number(p.price) * 1000));
    if (!price || !p.id.trim() || p.id.length > 64 || p.name.length > 255 ||
        p.category.length > 160 || p.manufacturer.length > 160 || (p.material?.length ?? 0) > 500) {
      throw new Error('Sản phẩm nguồn không hợp lệ.');
    }
    const variants = (p.size ?? []).map(entry => {
      const size = String(entry?.name ?? entry ?? '').trim();
      const stock = Number(entry?.amount ?? 0);
      if (!size || size.length > 64 || !Number.isInteger(stock) || stock < 0 || stock > 2147483647) {
        throw new Error('Size hoặc tồn kho không hợp lệ.');
      }
      const color = p.color || 'Chưa xác định';
      const id = createHash('sha256').update(JSON.stringify([p.id, color, size])).digest('hex');
      return { id, sku: p.id + '-' + size, color, size, price, stock };
    });
    return {
      id: p.id, name: p.name, description: p.description, category: p.category,
      manufacturer: p.manufacturer, material: p.material, status: p.status,
      images: [...new Set(p.images)], variants,
    };
  });
}

/** Tải danh sách sản phẩm. */
export async function loadProducts() {
  let data;
  try {
    const response = await fetch('https://be-project-reactjs.onrender.com/api/v1/product?sortType=0', {
      signal: AbortSignal.timeout(65000),
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    data = await response.json();
  } catch {
    console.warn('Không đọc được OnRender. Dùng 3 sản phẩm INITIAL_PRODUCTS và 9 biến thể mẫu.');
    data = sampleProducts();
  }
  return mapProducts(data);
}
