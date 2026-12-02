import useVariantEditForm from '../hooks/useVariantEditForm.js';
import { FiPlus, FiX } from 'react-icons/fi';
import Button from '@components/Button/Button.jsx';
import Modal from '../Modal/Modal';
import styles from './styles.module.scss';
const {
  actions,
  addImage,
  dialog,
  field,
  fieldGrid,
  form,
  header,
  imageError: imageErrorClass,
  imageGrid,
  imageItem,
  imageSection,
  primaryLabel,
  removeImage,
  switch: switchClass,
  switchField,
} = styles;
function VariantEditModal({
  variant,
  existingVariants,
  colors,
  sizes,
  productId,
  onClose,
  onSave,
}) {
  const {
    draft,
    setDraft,
    errors,
    imageError,
    readingImages,
    update,
    addImages,
    save,
  } = useVariantEditForm({
    variant,
    existingVariants,
    productId,
    onSave,
  });
  return (
    <Modal
      titleId='variant-edit-title'
      onClose={onClose}
      contentClassName={dialog}
    >
      <header className={header}>
        <h2 id='variant-edit-title'>Chỉnh sửa biến thể</h2>
        <Button
          variant='icon'
          type='button'
          aria-label='Đóng chỉnh sửa biến thể'
          onClick={onClose}
          content={<FiX aria-hidden='true' />}
        />
      </header>
      <form className={form} onSubmit={save} noValidate>
        <label className={field}>
          <span>SKU</span>
          <input
            value={draft.sku ?? ''}
            onChange={(event) => update('sku', event.target.value)}
            aria-invalid={Boolean(errors.sku)}
          />
          {errors.sku && <small role='alert'>{errors.sku}</small>}
        </label>
        <div className={fieldGrid}>
          <label className={field}>
            <span>Màu sắc</span>
            <select
              value={draft.color.name ?? ''}
              onChange={(event) => update('color', event.target.value)}
              aria-invalid={Boolean(errors.color)}
            >
              <option value=''>Chọn màu sắc</option>
              {colors.map((color) => (
                <option key={color} value={color}>
                  {color}
                </option>
              ))}
            </select>
            {errors.color && <small role='alert'>{errors.color}</small>}
          </label>
          <label className={field}>
            <span>Kích thước</span>
            <select
              value={draft.size ?? ''}
              onChange={(event) => update('size', event.target.value)}
              aria-invalid={Boolean(errors.size)}
            >
              <option value=''>Chọn kích thước</option>
              {sizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            {errors.size && <small role='alert'>{errors.size}</small>}
          </label>
          <label className={field}>
            <span>Giá bán (₫)</span>
            <input
              type='number'
              min='1'
              step='1'
              value={draft.price ?? ''}
              onChange={(event) => update('price', event.target.value)}
              aria-invalid={Boolean(errors.price)}
            />
            {errors.price && <small role='alert'>{errors.price}</small>}
          </label>
          <label className={field}>
            <span>Giá khuyến mãi (₫)</span>
            <input
              type='number'
              min='0'
              step='1'
              value={draft.salePrice ?? ''}
              onChange={(event) => update('salePrice', event.target.value)}
              aria-invalid={Boolean(errors.salePrice)}
            />
            {errors.salePrice && <small role='alert'>{errors.salePrice}</small>}
          </label>
          <label className={field}>
            <span>Tồn kho</span>
            <input
              type='number'
              min='0'
              step='1'
              value={draft.stock ?? ''}
              onChange={(event) => update('stock', event.target.value)}
              aria-invalid={Boolean(errors.stock)}
            />
            {errors.stock && <small role='alert'>{errors.stock}</small>}
          </label>
          <div className={switchField}>
            <span>Đang bán</span>
            <Button
              variant='ghost'
              size='compact'
              className={switchClass}
              type='button'
              role='switch'
              aria-checked={Boolean(draft.isActive)}
              aria-label='Trạng thái đang bán'
              onClick={() => update('isActive', !draft.isActive)}
              content={<i />}
            />
          </div>
        </div>

        <fieldset className={imageSection}>
          <legend>Hình ảnh biến thể</legend>
          <div className={imageGrid}>
            {draft.images.map((image, index) => (
              <div className={imageItem} key={`${index}-${image.slice(0, 24)}`}>
                <img src={image} alt={`Ảnh biến thể ${index + 1}`} />
                {index === 0 ? (
                  <span className={primaryLabel}>Ảnh chính</span>
                ) : (
                  <Button
                    variant='ghost'
                    size='compact'
                    type='button'
                    onClick={() =>
                      setDraft((current) => {
                        const images = [...current.images];
                        images.unshift(...images.splice(index, 1));
                        return {
                          ...current,
                          images,
                        };
                      })
                    }
                    content='Đặt làm chính'
                  />
                )}
                <Button
                  variant='icon'
                  type='button'
                  className={removeImage}
                  aria-label={`Xóa ảnh ${index + 1}`}
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      images: current.images.filter(
                        (_, imageIndex) => imageIndex !== index
                      ),
                    }))
                  }
                  content={<FiX aria-hidden='true' />}
                />
              </div>
            ))}
            <label className={addImage}>
              <input
                type='file'
                accept='image/*'
                multiple
                onChange={addImages}
                disabled={readingImages}
              />
              <FiPlus aria-hidden='true' />
              <span>{readingImages ? 'Đang đọc ảnh…' : 'Thêm ảnh'}</span>
            </label>
          </div>
          {imageError && (
            <p className={imageErrorClass} role='alert'>
              {imageError}
            </p>
          )}
        </fieldset>

        <footer className={actions}>
          <Button
            variant='ghost'
            size='compact'
            type='button'
            onClick={onClose}
            content='Hủy bỏ'
          />
          <Button
            variant='admin-primary'
            size='compact'
            type='submit'
            content='Lưu'
          />
        </footer>
      </form>
    </Modal>
  );
}
export default VariantEditModal;
