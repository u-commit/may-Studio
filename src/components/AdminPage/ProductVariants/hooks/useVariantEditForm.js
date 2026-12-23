import { useState } from 'react';
import { validateVariants } from '../../../../utils/variantValidation';
import {
  MAX_IMAGE_COUNT,
  MAX_IMAGE_BYTES,
  readImage,
} from '@/utils/imageUpload';
/** Quản lý trạng thái và thao tác biến thể edit biểu mẫu cho component. */
export default function useVariantEditForm({
  variant,
  existingVariants,
  productId,
  onSave,
}) {
  const [draft, setDraft] = useState(() => ({
    ...variant,
    color: {
      ...(variant.color ?? {}),
    },
    images: [...(variant.images ?? (variant.image ? [variant.image] : []))],
  }));
  const [errors, setErrors] = useState({});
  const [imageError, setImageError] = useState('');
  const [readingImages, setReadingImages] = useState(false);
  /** Cập nhật. */
  function update(field, value) {
    setDraft((current) => ({
      ...current,
      ...(field === 'color'
        ? {
            color: {
              ...current.color,
              name: value,
            },
          }
        : {
            [field]: value,
          }),
    }));
  }
  /** Thêm images. */
  async function addImages(event) {
    const files = [...(event.target.files ?? [])];
    event.target.value = '';
    setImageError('');
    const invalidType = files.some((file) => !file.type.startsWith('image/'));
    const tooLarge = files.some((file) => file.size > MAX_IMAGE_BYTES);
    if (invalidType) {
      setImageError('Chỉ chọn tệp hình ảnh.');
      return;
    }
    if (tooLarge) {
      setImageError('Mỗi ảnh không được vượt quá 512 KB.');
      return;
    }
    if (draft.images.length + files.length > MAX_IMAGE_COUNT) {
      setImageError(`Mỗi biến thể được thêm tối đa ${MAX_IMAGE_COUNT} ảnh.`);
      return;
    }
    setReadingImages(true);
    try {
      const images = await Promise.all(files.map(readImage));
      setDraft((current) => ({
        ...current,
        images: [...current.images, ...images],
      }));
    } catch (error) {
      setImageError(error.message);
    } finally {
      setReadingImages(false);
    }
  }
  /** Lưu. */
  function save(event) {
    event.preventDefault();
    const nextDraft = {
      ...draft,
      price: draft.price === '' ? '' : Number(draft.price),
      salePrice:
        draft.salePrice === '' || draft.salePrice == null
          ? null
          : Number(draft.salePrice),
      stock: draft.stock === '' ? '' : Number(draft.stock),
      isActive: Boolean(draft.isActive),
      status: draft.isActive ? 'active' : 'inactive',
      image: draft.images[0] ?? '',
    };
    const nextErrors = validateVariants(
      [nextDraft],
      existingVariants,
      productId
    );
    const rowErrors = nextErrors[nextDraft.id] ?? {};
    setErrors(rowErrors);
    if (Object.keys(rowErrors).length) return;
    onSave(nextDraft);
  }
  return {
    draft,
    setDraft,
    errors,
    imageError,
    readingImages,
    update,
    addImages,
    save,
  };
}
