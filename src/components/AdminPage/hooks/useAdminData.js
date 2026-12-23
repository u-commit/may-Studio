import { useEffect, useState } from 'react';
import useProducts from '../../../hooks/useProducts.js';
import {
  INITIAL_CATALOG,
  PRODUCT_FIELD_BY_CATALOG,
  STORAGE_KEYS,
} from '../constants';
import { mergeProductCatalog } from '../productAdapter';
import { deleteProductChange, saveProductChange } from '../../../utils/productStore';
import { removeProductVariants } from '../../../apis/productVariantsService';
import { isVariantOptionUsed, renameVariantOption } from '../../../apis/productVariantsService';
import { getJSON, setJSON } from '../../../utils/storage.js';

/** Đọc saved. */
function readSaved(key, fallback) {
  try {
    return getJSON(key, fallback);
  } catch {
    return fallback;
  }
}

/** Quản lý trạng thái và thao tác quản trị viên dữ liệu cho component. */
function useAdminData() {
  const { products, setProducts, loading: productsLoading, error: productsError, retry } = useProducts();

  const [catalog, setCatalog] = useState(() => {
    const saved = readSaved(STORAGE_KEYS.catalog, INITIAL_CATALOG);

    return {
      ...INITIAL_CATALOG,
      ...saved,
      manufacturerDetails: {
        ...INITIAL_CATALOG.manufacturerDetails,
        ...(saved.manufacturerDetails ?? {}),
      },
      colorDetails: { ...INITIAL_CATALOG.colorDetails, ...(saved.colorDetails ?? {}) },
    };
  });

  useEffect(() => {
    setJSON(STORAGE_KEYS.catalog, catalog);
  }, [catalog]);

  /** Thực hiện chức năng reload danh sách sản phẩm. */
  function reloadProducts() {
    retry();
  }

  /** Lưu sản phẩm. */
  function saveProduct(product, { isNew }) {
    saveProductChange(product, { isNew });

    setProducts((current) =>
      isNew
        ? [product, ...current]
        : current.map((item) => (item.id === product.id ? product : item))
    );
  }

  /** Xóa sản phẩm. */
  function deleteProduct(id) {
    const product = products.find((item) => item.id === id);

    if (!product) return;

    if (window.confirm(`Xóa sản phẩm “${product.name}”?`)) {
      if (!removeProductVariants(id)) {
        window.alert(
          'Không thể xóa biến thể của sản phẩm khỏi bộ nhớ trình duyệt.'
        );
        return;
      }
      deleteProductChange(id);
      setProducts((current) => current.filter((item) => item.id !== id));
    }
  }

  /** Thêm catalog mục. */
  function addCatalogItem(type, rawValue) {
    const value = rawValue.trim();
    if (!value) return;

    setCatalog((current) => {
      if (
        current[type].some((item) => item.toLowerCase() === value.toLowerCase())
      ) {
        return current;
      }

      const next = {
        ...current,
        [type]: [...current[type], value],
      };

      if (type === 'manufacturers') {
        next.manufacturerDetails = {
          ...(current.manufacturerDetails ?? {}),
          [value]: {
            description: '',
            logoUrl: '',
            contactName: '',
            phone: '',
            email: '',
            address: '',
          },
        };
      }
      if (type === 'colors') next.colorDetails = { ...(current.colorDetails ?? {}), [value]: '#d9dfd8' };

      return next;
    });
  }

  /** Thực hiện chức năng rename catalog mục. */
  function renameCatalogItem(type, oldValue, newValueInput) {
    const newValue = newValueInput.trim();

    if (!newValue || oldValue === newValue) return;

    if (
      catalog[type].some(
        (item) => item !== oldValue && item.toLocaleLowerCase('vi') === newValue.toLocaleLowerCase('vi')
      )
    ) {
      window.alert('Tên này đã có trong danh mục.');
      return;
    }

    if (['colors', 'sizes'].includes(type) && !renameVariantOption(type, oldValue, newValue)) {
      window.alert('Không thể cập nhật biến thể trong bộ nhớ.');
      return;
    }

    setCatalog((current) => {
      const next = {
        ...current,
        [type]: current[type].map((item) =>
          item === oldValue ? newValue : item
        ),
      };

      if (type === 'manufacturers') {
        const manufacturerDetails = {
          ...(current.manufacturerDetails ?? {}),
        };

        manufacturerDetails[newValue] = manufacturerDetails[oldValue] ?? {};

        delete manufacturerDetails[oldValue];
        next.manufacturerDetails = manufacturerDetails;
      }
      if (type === 'colors') {
        const colorDetails = { ...(current.colorDetails ?? {}) };
        colorDetails[newValue] = colorDetails[oldValue] ?? '#d9dfd8';
        delete colorDetails[oldValue];
        next.colorDetails = colorDetails;
      }

      return next;
    });

    const field = PRODUCT_FIELD_BY_CATALOG[type];

    const updatedProducts = products.map((product) => {
      return ['categories', 'manufacturers'].includes(type) && product[field] === oldValue
        ? { ...product, [field]: newValue }
        : product;
    });

    setProducts(updatedProducts);

    updatedProducts.forEach((product, index) => {
      if (product !== products[index]) {
        saveProductChange(product);
      }
    });
  }

  /** Xóa catalog mục. */
  function deleteCatalogItem(type, value) {
    const field = PRODUCT_FIELD_BY_CATALOG[type];

    const usedByProducts = ['categories', 'manufacturers'].includes(type) && products.some((product) => product[field] === value);
    const usedByVariants = ['colors', 'sizes'].includes(type) && isVariantOptionUsed(type, value);

    if (usedByProducts || usedByVariants) {
      window.alert(
        `Không thể xóa ${value}: ${usedByProducts ? 'đang được sản phẩm sử dụng' : 'đang được biến thể sử dụng'}.`
      );
      return;
    }

    setCatalog((current) => {
      const next = {
        ...current,
        [type]: current[type].filter((item) => item !== value),
      };

      if (type === 'manufacturers') {
        const manufacturerDetails = {
          ...(current.manufacturerDetails ?? {}),
        };

        delete manufacturerDetails[value];
        next.manufacturerDetails = manufacturerDetails;
      }
      if (type === 'colors') {
        const colorDetails = { ...(current.colorDetails ?? {}) };
        delete colorDetails[value];
        next.colorDetails = colorDetails;
      }

      return next;
    });
  }

  /** Lưu nhà sản xuất thông tin chi tiết. */
  function saveManufacturerDetails(name, details) {
    setCatalog((current) => ({
      ...current,
      manufacturerDetails: {
        ...(current.manufacturerDetails ?? {}),
        [name]: details,
      },
    }));
  }

  /** Lưu màu sắc detail. */
  function saveColorDetail(name, hex) {
    setCatalog((current) => ({ ...current, colorDetails: { ...(current.colorDetails ?? {}), [name]: hex } }));
  }

  return {
    products,
    setProducts,
    productsLoading,
    productsError,
    retryProducts: retry,
    reloadProducts,
    catalog: mergeProductCatalog(catalog, products),
    saveProduct,
    deleteProduct,
    addCatalogItem,
    renameCatalogItem,
    deleteCatalogItem,
    saveManufacturerDetails,
    saveColorDetail,
  };
}

export default useAdminData;
