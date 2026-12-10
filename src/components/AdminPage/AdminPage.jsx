import useAdminPage from './hooks/useAdminPage.js';
import AdminSidebar from './AdminSidebar/AdminSidebar';
import CatalogManager from './CatalogManager/CatalogManager';
import CustomerList from './CustomerList/CustomerList';
import AdminHeader from './AdminHeader/AdminHeader';
import styles from './styles.module.scss';
const { apiNotice, secondaryButton } = styles;
import PageHeading from './PageHeading/PageHeading';
import OverviewDashboard from './OverviewDashboard/OverviewDashboard';
import ProductsSection from './ProductsSection/ProductsSection';
import ProductVariants from './ProductVariants/ProductVariants';
import OrdersSection from './OrdersSection/OrdersSection';
function AdminPage() {
  const {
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
  } = useAdminPage();
  const { adminShell, mainContent, pageContent } = styles;
  return (
    <div className={adminShell}>
      <AdminSidebar activePage={page} onNavigate={setPage} />

      <main className={mainContent}>
        <AdminHeader pageTitle={pageTitle} />
        <div className={pageContent}>
          <PageHeading
            pageTitle={pageTitle}
            showAddProduct={page === 'products'}
            onAddProduct={startAddProduct}
          />

          {(page === 'products' || page === 'catalog') &&
            (productsLoading || productsError) && (
              <div
                className={apiNotice}
                role={productsError ? 'alert' : 'status'}
              >
                <span>
                  {productsError
                    ? `Không tải được sản phẩm từ API: ${productsError.message}`
                    : 'Đang tải dữ liệu sản phẩm từ API...'}
                </span>

                {productsError && (
                  <button
                    className={secondaryButton}
                    type='button'
                    onClick={reloadProducts}
                  >
                    Thử lại
                  </button>
                )}
              </div>
            )}

          {page === 'overview' && (
            <OverviewDashboard
              products={products}
              variantSummaries={variantCatalog.summaries}
              customers={customers}
              onAddProduct={startAddProduct}
              onViewOrders={() => setPage('orders')}
            />
          )}
          {page === 'products' && (
            <ProductsSection
              products={products}
              catalog={catalog}
              variantSummaries={variantCatalog.summaries}
              variantsLoading={variantCatalog.loading}
              productsLoading={productsLoading}
              productsError={productsError}
              form={form}
              formOpen={formOpen}
              editing={Boolean(editingId)}
              onChange={handleChange}
              onAddProductImages={addProductImages}
              onRemoveProductImage={removeProductImage}
              imageUploading={imageUploading}
              imageError={imageError}
              onSubmit={handleSaveProduct}
              onCancel={closeProductForm}
              onEdit={editProduct}
              onDelete={deleteProduct}
              onManageVariants={setVariantProduct}
            />
          )}
          {variantProduct && (
            <ProductVariants
              key={variantProduct.id}
              product={variantProduct}
              products={products}
              catalog={catalog}
              allVariants={variantCatalog.variants}
              onClose={() => setVariantProduct(null)}
              onSaved={variantCatalog.retry}
            />
          )}
          {page === 'catalog' && (
            <CatalogManager
              catalog={catalog}
              products={products}
              variantSummaries={variantCatalog.summaries}
              productsLoading={productsLoading}
              productsError={productsError}
              onAdd={addCatalogItem}
              onRename={renameCatalogItem}
              onDelete={deleteCatalogItem}
              onSaveManufacturerDetails={saveManufacturerDetails}
            />
          )}
          {page === 'orders' && <OrdersSection />}
          {page === 'customers' && (
            <CustomerList customers={customers} onToggle={toggleCustomer} />
          )}
        </div>
      </main>
    </div>
  );
}
export default AdminPage;
