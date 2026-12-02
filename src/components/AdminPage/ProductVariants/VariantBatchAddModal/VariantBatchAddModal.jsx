import useVariantBatchForm from '../hooks/useVariantBatchForm.js';
import { MAX_IMAGE_COUNT } from '@/utils/imageUpload';
import { FiPlus, FiTrash2, FiUpload, FiX } from 'react-icons/fi';
import Button from '@components/Button/Button.jsx';
import Modal from '../Modal/Modal';
import styles from './styles.module.scss';
const {
  actions,
  addImage,
  addRow: addRowClass,
  dialog,
  field,
  fieldGrid,
  form,
  formError: formErrorClass,
  header,
  imageError,
  imageGrid,
  imageItem,
  imageSection,
  rowCard,
  rowHeading,
  rowList,
} = styles;
function VariantBatchAddModal({
  product,
  colors,
  sizes,
  existingVariants,
  onClose,
  onAdd,
}) {
  const {
    rows,
    errors,
    imageErrors,
    readingRows,
    formError,
    matrixMode,
    setMatrixMode,
    matrixColors,
    setMatrixColors,
    matrixSizes,
    setMatrixSizes,
    matrixPrice,
    setMatrixPrice,
    matrixStock,
    setMatrixStock,
    colorOptions,
    isReadingImages,
    updateRow,
    addRow,
    removeRow,
    addImages,
    removeImage,
    submit,
    addMatrix,
  } = useVariantBatchForm({
    product,
    colors,
    existingVariants,
    onAdd,
  });
  return (
    <Modal
      titleId='variant-batch-add-title'
      onClose={onClose}
      contentClassName={dialog}
    >
      <header className={header}>
        <div>
          <h3 id='variant-batch-add-title'>Thêm biến thể</h3>
        </div>
        <Button
          variant='icon'
          type='button'
          aria-label='Đóng thêm biến thể'
          onClick={onClose}
          content={<FiX aria-hidden='true' />}
        />
      </header>

      <form className={form} onSubmit={submit} noValidate>
        <Button
          variant='outline'
          size='compact'
          type='button'
          onClick={() => setMatrixMode((value) => !value)}
          content={
            matrixMode ? 'Thêm từng biến thể' : 'Tạo theo ma trận màu × cỡ'
          }
        />
        {matrixMode && (
          <section className={rowCard}>
            <label className={field}>
              <span>Màu sắc (chọn nhiều)</span>
              <select
                multiple
                value={matrixColors}
                onChange={(event) =>
                  setMatrixColors(
                    [...event.target.selectedOptions].map(
                      (option) => option.value
                    )
                  )
                }
              >
                {colorOptions.map((color) => (
                  <option key={color.name} value={color.name}>
                    {color.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={field}>
              <span>Kích cỡ (chọn nhiều)</span>
              <select
                multiple
                value={matrixSizes}
                onChange={(event) =>
                  setMatrixSizes(
                    [...event.target.selectedOptions].map(
                      (option) => option.value
                    )
                  )
                }
              >
                {sizes.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
            <label className={field}>
              <span>Giá bán mặc định (₫)</span>
              <input
                type='number'
                min='1'
                step='1'
                value={matrixPrice}
                onChange={(event) => setMatrixPrice(event.target.value)}
              />
            </label>
            <label className={field}>
              <span>Tồn kho mặc định</span>
              <input
                type='number'
                min='0'
                step='1'
                value={matrixStock}
                onChange={(event) => setMatrixStock(event.target.value)}
              />
            </label>
            <Button
              variant='primary'
              size='compact'
              type='button'
              onClick={addMatrix}
              content='Tạo ma trận biến thể'
            />
          </section>
        )}
        {!matrixMode && (
          <div className={rowList}>
            {rows.map((row, index) => {
              const rowErrors = errors[row.id] ?? {};
              return (
                <section className={rowCard} key={row.id}>
                  <div className={rowHeading}>
                    <h3>Biến thể</h3>
                    <Button
                      variant='ghost'
                      size='compact'
                      type='button'
                      disabled={readingRows[row.id]}
                      onClick={() => removeRow(row.id)}
                      content={
                        <>
                          <FiTrash2 aria-hidden='true' /> Xóa biến thể
                        </>
                      }
                    />
                  </div>

                  <div className={fieldGrid}>
                    <label className={field}>
                      <span>Màu sắc</span>
                      <select
                        value={row.color.name}
                        aria-invalid={Boolean(
                          rowErrors.color || rowErrors.combination
                        )}
                        onChange={(event) =>
                          updateRow(row.id, 'color', event.target.value)
                        }
                      >
                        <option value=''>Chọn màu sắc</option>
                        {colorOptions.map((color) => (
                          <option key={color.name} value={color.name}>
                            {color.name}
                          </option>
                        ))}
                        {row.color.name &&
                          !colorOptions.some(
                            (color) => color.name === row.color.name
                          ) && (
                            <option value={row.color.name}>
                              {row.color.name}
                            </option>
                          )}
                      </select>
                      {(rowErrors.color || rowErrors.combination) && (
                        <small role='alert'>
                          {rowErrors.color || rowErrors.combination}
                        </small>
                      )}
                    </label>

                    <label className={field}>
                      <span>Kích thước</span>
                      <select
                        value={row.size}
                        aria-invalid={Boolean(
                          rowErrors.size || rowErrors.combination
                        )}
                        onChange={(event) =>
                          updateRow(row.id, 'size', event.target.value)
                        }
                      >
                        <option value=''>Chọn kích thước</option>
                        {sizes.map((size) => (
                          <option key={size} value={size}>
                            {size}
                          </option>
                        ))}
                        {row.size && !sizes.includes(row.size) && (
                          <option value={row.size}>{row.size}</option>
                        )}
                      </select>
                      {rowErrors.size && (
                        <small role='alert'>{rowErrors.size}</small>
                      )}
                    </label>

                    <label className={field}>
                      <span>SKU</span>
                      <input
                        value={row.sku}
                        aria-invalid={Boolean(rowErrors.sku)}
                        onChange={(event) =>
                          updateRow(row.id, 'sku', event.target.value)
                        }
                        placeholder='Tự tạo từ màu và kích thước'
                      />
                      {rowErrors.sku && (
                        <small role='alert'>{rowErrors.sku}</small>
                      )}
                    </label>

                    <label className={field}>
                      <span>Giá bán (₫)</span>
                      <input
                        type='number'
                        min='1'
                        step='1'
                        value={row.price}
                        aria-invalid={Boolean(rowErrors.price)}
                        onChange={(event) =>
                          updateRow(
                            row.id,
                            'price',
                            event.target.value === ''
                              ? ''
                              : Number(event.target.value)
                          )
                        }
                      />
                      {rowErrors.price && (
                        <small role='alert'>{rowErrors.price}</small>
                      )}
                    </label>

                    <label className={field}>
                      <span>Giá khuyến mãi (₫)</span>
                      <input
                        type='number'
                        min='0'
                        step='1'
                        value={row.salePrice ?? ''}
                        aria-invalid={Boolean(rowErrors.salePrice)}
                        onChange={(event) =>
                          updateRow(
                            row.id,
                            'salePrice',
                            event.target.value === ''
                              ? null
                              : Number(event.target.value)
                          )
                        }
                      />
                      {rowErrors.salePrice && (
                        <small role='alert'>{rowErrors.salePrice}</small>
                      )}
                    </label>

                    <label className={field}>
                      <span>Tồn kho</span>
                      <input
                        type='number'
                        min='0'
                        step='1'
                        value={row.stock}
                        aria-invalid={Boolean(rowErrors.stock)}
                        onChange={(event) =>
                          updateRow(
                            row.id,
                            'stock',
                            event.target.value === ''
                              ? ''
                              : Number(event.target.value)
                          )
                        }
                      />
                      {rowErrors.stock && (
                        <small role='alert'>{rowErrors.stock}</small>
                      )}
                    </label>
                  </div>

                  <fieldset className={imageSection}>
                    <legend>Ảnh riêng cho biến thể</legend>
                    <div className={imageGrid}>
                      {row.images.map((image, imageIndex) => (
                        <div className={imageItem} key={imageIndex}>
                          <img src={image} alt={'Ảnh ' + (imageIndex + 1)} />
                          <Button
                            variant='icon'
                            type='button'
                            aria-label={'Xóa ảnh ' + (imageIndex + 1)}
                            onClick={() => removeImage(row.id, imageIndex)}
                            content={<FiX aria-hidden='true' />}
                          />
                        </div>
                      ))}
                      {row.images.length < MAX_IMAGE_COUNT && (
                        <label className={addImage}>
                          <input
                            type='file'
                            accept='image/*'
                            multiple
                            aria-label={'Thêm ảnh cho biến thể ' + (index + 1)}
                            disabled={readingRows[row.id]}
                            onChange={(event) => addImages(row.id, event)}
                          />
                          <FiUpload aria-hidden='true' />
                          <span>
                            {readingRows[row.id] ? 'Đang đọc ảnh…' : 'Thêm ảnh'}
                          </span>
                        </label>
                      )}
                    </div>
                    {imageErrors[row.id] && (
                      <small className={imageError} role='alert'>
                        {imageErrors[row.id]}
                      </small>
                    )}
                  </fieldset>
                </section>
              );
            })}
          </div>
        )}

        {formError && (
          <p className={formErrorClass} role='alert'>
            {formError}
          </p>
        )}

        <div className={addRowClass}>
          <Button
            variant='outline'
            size='compact'
            type='button'
            onClick={addRow}
            content={
              <>
                <FiPlus aria-hidden='true' /> Thêm biến thể
              </>
            }
          />
        </div>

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
            disabled={isReadingImages || matrixMode}
            content='Thêm vào danh sách'
          />
        </footer>
      </form>
    </Modal>
  );
}
export default VariantBatchAddModal;
