import ProductForm from '../ProductForm/ProductForm';
import ProductList from '../ProductList/ProductList';
function ProductsSection({
  products,
  catalog,
  variantSummaries,
  variantsLoading,
  productsLoading,
  productsError,
  form,
  formOpen,
  editing,
  onChange,
  onAddProductImages,
  onRemoveProductImage,
  imageUploading,
  imageError,
  onSubmit,
  onCancel,
  onEdit,
  onDelete,
  onManageVariants,
}) {
  if (formOpen) {
    return (
      <ProductForm
        form={form}
        catalog={catalog}
        editing={editing}
        onChange={onChange}
        onAddProductImages={onAddProductImages}
        onRemoveProductImage={onRemoveProductImage}
        imageUploading={imageUploading}
        imageError={imageError}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />
    );
  }

  return (
    <ProductList
      products={products}
      categories={catalog.categories}
      variantSummaries={variantSummaries}
      variantsLoading={variantsLoading}
      loading={productsLoading}
      loadError={productsError}
      onEdit={onEdit}
      onDelete={onDelete}
      onManageVariants={onManageVariants}
    />
  );
}
export default ProductsSection;
