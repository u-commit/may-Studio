import {
  FiBox,
  FiGrid,
  FiLayers,
  FiShoppingBag,
  FiUsers,
} from 'react-icons/fi';
import { CUSTOMER_STORAGE_KEY } from '../../utils/customerStore';

export const STORAGE_KEYS = {
  products: 'may-studio-admin-products',
  customers: CUSTOMER_STORAGE_KEY,
  catalog: 'may-studio-admin-catalog',
};

export const ADMIN_NAV_ITEMS = [
  { id: 'overview', label: 'Tổng quan', icon: FiGrid },
  { id: 'products', label: 'Sản phẩm', icon: FiBox },
  { id: 'orders', label: 'Đơn hàng', icon: FiShoppingBag },
  { id: 'catalog', label: 'Danh mục', icon: FiLayers },
  { id: 'customers', label: 'Quản lý tài khoản', icon: FiUsers },
];

export const CATALOG_LABELS = {
  categories: 'Danh mục',
  manufacturers: 'Nhà sản xuất',
  colors: 'Màu sắc',
  sizes: 'Kích cỡ',
};

export const INITIAL_PRODUCTS = [
  {
    id: 'SP-001',
    name: 'Áo sơ mi linen An Nhiên',
    description: 'Chất linen mềm, thoáng mát, phù hợp mặc hằng ngày.',
    images: [],
    category: 'Áo',
    manufacturer: 'MÂY Atelier',
    status: 'active',
  },
  {
    id: 'SP-002',
    name: 'Váy midi Hoa Nắng',
    description: 'Dáng midi nữ tính với chất vải nhẹ và rủ tự nhiên.',
    images: [],
    category: 'Váy',
    manufacturer: 'MÂY Atelier',
    status: 'active',
  },
  {
    id: 'SP-003',
    name: 'Áo cardigan Sương Mai',
    description: 'Cardigan mềm nhẹ cho những ngày thời tiết dịu mát.',
    images: [],
    category: 'Áo',
    manufacturer: 'Nhà Mây',
    status: 'active',
  },
];

export const INITIAL_CUSTOMERS = [];

export const INITIAL_CATALOG = {
  categories: ['Áo', 'Váy', 'Quần', 'Phụ kiện'],
  manufacturers: ['MÂY Atelier', 'Nhà Mây'],
  manufacturerDetails: {
    'MÂY Atelier': {
      description: 'Thương hiệu thiết kế thời trang nữ.',
      logoUrl: '',
      contactName: '',
      phone: '',
      email: '',
      address: '',
    },
    'Nhà Mây': {
      description: 'Đối tác sản xuất và phụ kiện thủ công.',
      logoUrl: '',
      contactName: '',
      phone: '',
      email: '',
      address: '',
    },
  },
  colors: ['Trắng kem', 'Vàng bơ', 'Nâu đất', 'Xanh sage', 'Đen'],
  sizes: ['S', 'M', 'L', 'XL', 'Freesize'],
  colorDetails: {
    'Trắng kem': '#f3eee4',
    'Vàng bơ': '#ead69b',
    'Nâu đất': '#92725d',
    'Xanh sage': '#a8b7a0',
    Đen: '#000000',
  },
};

export const BLANK_PRODUCT = {
  status: 'draft',
  name: '',
  description: '',
  images: [],
  uploadedImages: [],
  category: '',
  manufacturer: '',
};

export const PRODUCT_FIELD_BY_CATALOG = {
  categories: 'category',
  manufacturers: 'manufacturer',
  colors: 'color',
  sizes: 'sizes',
};
