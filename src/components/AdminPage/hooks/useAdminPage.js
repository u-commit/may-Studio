import { useState } from 'react';
import useAdminData from './useAdminData';
import useAdminCustomers from './useAdminCustomers';
import useProductForm from './useProductForm';
import useVariantCatalog from '../ProductVariants/hooks/useVariantCatalog';
/** Quản lý trạng thái và thao tác quản trị viên trang cho component. */
export default function useAdminPage() {
  const [page, setPage] = useState('overview');
  const [variantProduct, setVariantProduct] = useState(null);
  const {
    products,
    productsLoading,
    productsError,
    reloadProducts,
    catalog,
    saveProduct,
    deleteProduct,
    addCatalogItem,
    renameCatalogItem,
    deleteCatalogItem,
    saveManufacturerDetails,
  } = useAdminData();
  const { customers, toggleCustomer } = useAdminCustomers();
  const variantCatalog = useVariantCatalog(products, productsLoading);
  const {
    form,
    editingId,
    formOpen,
    startAddProduct,
    editProduct,
    closeProductForm,
    handleChange,
    addProductImages,
    removeProductImage,
    imageUploading,
    imageError,
    saveProduct: handleSaveProduct,
  } = useProductForm({
    catalog,
    onSaveProduct: (product, options) => {
      saveProduct(product, options);
      if (options.isNew) setVariantProduct(product);
    },
    setPage,
  });
  const pageTitle = {
    overview: 'Tổng quan',
    products: 'Sản phẩm',
    orders: 'Đơn hàng',
    catalog: 'Danh mục',
    customers: 'Quản lý tài khoản',
  }[page];
  return {
    page,
    setPage,
    variantProduct,
    setVariantProduct,
    products,
    productsLoading,
    productsError,
    reloadProducts,
    catalog,
    deleteProduct,
    addCatalogItem,
    renameCatalogItem,
    deleteCatalogItem,
    saveManufacturerDetails,
    customers,
    toggleCustomer,
    variantCatalog,
    form,
    editingId,
    formOpen,
    startAddProduct,
    editProduct,
    closeProductForm,
    handleChange,
    addProductImages,
    removeProductImage,
    imageUploading,
    imageError,
    handleSaveProduct,
    pageTitle,
  };
}
