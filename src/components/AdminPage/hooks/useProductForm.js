import { useRef, useState } from 'react';
import { BLANK_PRODUCT } from '../constants';

import {
  MAX_IMAGE_COUNT as MAX_PRODUCT_UPLOADS,
  MAX_IMAGE_BYTES as MAX_PRODUCT_IMAGE_BYTES,
  readImage,
} from '@/utils/imageUpload';

/** Quản lý trạng thái và thao tác sản phẩm biểu mẫu cho component. */
function useProductForm({ catalog, onSaveProduct, setPage }) {
  const [form, setForm] = useState(BLANK_PRODUCT);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState('');
  const uploadGeneration = useRef(0);

  /** Thực hiện chức năng start add sản phẩm. */
  function startAddProduct() {
    uploadGeneration.current += 1;
    setImageUploading(false);
    setForm({
      ...BLANK_PRODUCT,
      category: catalog.categories[0] ?? '',
      manufacturer: catalog.manufacturers[0] ?? '',
    });

    setEditingId(null);
    setFormOpen(true);
    setImageError('');
    setPage('products');
  }

  /** Thực hiện chức năng edit sản phẩm. */
  function editProduct(product) {
    uploadGeneration.current += 1;
    setImageUploading(false);
    setForm({
      ...product,
      description: product.description ?? '',
      images: [...(product.images ?? [])],
      uploadedImages: [],
      status: product.status ?? 'active',
    });

    setEditingId(product.id);
    setFormOpen(true);
    setImageError('');
    setPage('products');
  }

  /** Đóng sản phẩm biểu mẫu. */
  function closeProductForm() {
    uploadGeneration.current += 1;
    setForm(BLANK_PRODUCT);
    setEditingId(null);
    setFormOpen(false);
    setImageError('');
    setImageUploading(false);
  }

  /** Xử lý change. */
  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  /** Thêm sản phẩm images. */
  async function addProductImages(event) {
    const files = [...(event.currentTarget.files ?? [])];
    event.currentTarget.value = '';
    setImageError('');
    if (!files.length) return;

    if (files.some((file) => !file.type.startsWith('image/'))) {
      setImageError('Chỉ chọn tệp hình ảnh.');
      return;
    }
    if (files.some((file) => file.size > MAX_PRODUCT_IMAGE_BYTES)) {
      setImageError('Mỗi ảnh không được vượt quá 512 KB.');
      return;
    }
    if (
      (form.uploadedImages?.length ?? 0) + files.length >
      MAX_PRODUCT_UPLOADS
    ) {
      setImageError(
        `Mỗi sản phẩm được tải lên tối đa ${MAX_PRODUCT_UPLOADS} ảnh.`
      );
      return;
    }

    const generation = ++uploadGeneration.current;
    setImageUploading(true);
    try {
      const images = await Promise.all(files.map(readImage));
      if (generation !== uploadGeneration.current) return;
      setForm((current) => ({
        ...current,
        uploadedImages: [...(current.uploadedImages ?? []), ...images],
      }));
    } catch (error) {
      if (generation === uploadGeneration.current)
        setImageError(error.message || 'Không đọc được ảnh đã chọn.');
    } finally {
      if (generation === uploadGeneration.current) setImageUploading(false);
    }
  }

  /** Xóa sản phẩm hình ảnh. */
  function removeProductImage(source, imageIndex) {
    setForm((current) =>
      source === 'uploaded'
        ? {
            ...current,
            uploadedImages: (current.uploadedImages ?? []).filter(
              (_, index) => index !== imageIndex
            ),
          }
        : {
            ...current,
            images: (current.images ?? []).filter(
              (_, index) => index !== imageIndex
            ),
          }
    );
  }

  /** Lưu sản phẩm. */
  function saveProduct(event) {
    event.preventDefault();
    if (imageUploading) return;

    const { images: currentImages, uploadedImages, ...productFields } = form;
    delete productFields.price;
    delete productFields.stock;
    delete productFields.color;
    delete productFields.sizes;
    const images = [
      ...new Set([...(currentImages ?? []), ...(uploadedImages ?? [])]),
    ];

    const product = {
      ...productFields,
      id: editingId ?? `SP-${Date.now()}`,
      images,
      status: form.status === 'active' ? 'active' : 'draft',
    };

    onSaveProduct(product, { isNew: !editingId });
    closeProductForm();
  }

  return {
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
    saveProduct,
  };
}

export default useProductForm;
