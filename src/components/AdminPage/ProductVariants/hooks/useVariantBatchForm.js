import { useState } from 'react';
import {
  createVariantId,
  createVariantSKU,
  getColorHex,
} from '../../../../apis/productVariantsService';
import { validateVariants } from '../../../../utils/variantValidation';
import { createVariantMatrix } from '../../../../utils/variantMatrix.js';
import {
  MAX_IMAGE_COUNT,
  MAX_IMAGE_BYTES,
  readImage,
} from '@/utils/imageUpload';
/** Tạo draft. */
function createDraft(product) {
  return {
    id: 'new-' + createVariantId(),
    productId: String(product.id),
    productName: product.name,
    color: {
      name: '',
      hex: '',
    },
    size: '',
    sku: '',
    price: 0,
    salePrice: null,
    stock: 0,
    isActive: true,
    status: 'active',
    images: [],
    image: '',
    skuEdited: false,
  };
}
/** Quản lý trạng thái và thao tác biến thể batch biểu mẫu cho component. */
export default function useVariantBatchForm({
  product,
  colors,
  existingVariants,
  onAdd,
}) {
  const [rows, setRows] = useState(() => [createDraft(product)]);
  const [errors, setErrors] = useState({});
  const [imageErrors, setImageErrors] = useState({});
  const [readingRows, setReadingRows] = useState({});
  const [formError, setFormError] = useState('');
  const [matrixMode, setMatrixMode] = useState(false);
  const [matrixColors, setMatrixColors] = useState([]);
  const [matrixSizes, setMatrixSizes] = useState([]);
  const [matrixPrice, setMatrixPrice] = useState('');
  const [matrixStock, setMatrixStock] = useState('0');
  const colorOptions = colors.map((color) =>
    typeof color === 'string'
      ? {
          name: color,
          hex: getColorHex(color),
        }
      : color
  );
  const isReadingImages = Object.values(readingRows).some(Boolean);
  /** Cập nhật row. */
  function updateRow(id, field, value) {
    setRows((current) =>
      current.map((row) => {
        if (row.id !== id) return row;
        if (field === 'color') {
          const color = colorOptions.find((option) => option.name === value);
          const next = {
            ...row,
            color: {
              name: value,
              hex: color?.hex || getColorHex(value),
            },
          };
          if (!row.skuEdited)
            next.sku =
              value && row.size
                ? createVariantSKU(product, value, row.size)
                : '';
          return next;
        }
        const next = {
          ...row,
          [field]: value,
        };
        if (field === 'sku') next.skuEdited = true;
        if (field === 'size' && !row.skuEdited) {
          next.sku =
            row.color.name && value
              ? createVariantSKU(product, row.color.name, value)
              : '';
        }
        return next;
      })
    );
    setErrors((current) => {
      const next = {
        ...current,
      };
      if (next[id]) {
        next[id] = {
          ...next[id],
        };
        delete next[id][field];
        if (field === 'color' || field === 'size') delete next[id].combination;
      }
      return next;
    });
    setFormError('');
  }
  /** Thêm row. */
  function addRow() {
    setRows((current) => [...current, createDraft(product)]);
    setFormError('');
  }
  /** Xóa row. */
  function removeRow(id) {
    setRows((current) => current.filter((row) => row.id !== id));
    setErrors((current) => {
      const next = {
        ...current,
      };
      delete next[id];
      return next;
    });
    setImageErrors((current) => {
      const next = {
        ...current,
      };
      delete next[id];
      return next;
    });
  }
  /** Thêm images. */
  async function addImages(id, event) {
    const files = [...(event.target.files ?? [])];
    event.target.value = '';
    setImageErrors((current) => ({
      ...current,
      [id]: '',
    }));
    const row = rows.find((item) => item.id === id);
    if (!files.length || !row) return;
    if (files.some((file) => !file.type.startsWith('image/'))) {
      setImageErrors((current) => ({
        ...current,
        [id]: 'Chỉ chọn tệp hình ảnh.',
      }));
      return;
    }
    if (files.some((file) => file.size > MAX_IMAGE_BYTES)) {
      setImageErrors((current) => ({
        ...current,
        [id]: 'Mỗi ảnh không được vượt quá 512 KB.',
      }));
      return;
    }
    if (row.images.length + files.length > MAX_IMAGE_COUNT) {
      setImageErrors((current) => ({
        ...current,
        [id]: 'Mỗi biến thể được thêm tối đa 4 ảnh.',
      }));
      return;
    }
    setReadingRows((current) => ({
      ...current,
      [id]: true,
    }));
    try {
      const images = await Promise.all(files.map(readImage));
      setRows((current) =>
        current.map((item) =>
          item.id === id
            ? {
                ...item,
                images: [...item.images, ...images],
                image: item.images[0] || images[0] || '',
              }
            : item
        )
      );
    } catch (error) {
      setImageErrors((current) => ({
        ...current,
        [id]: error.message || 'Không đọc được ảnh đã chọn.',
      }));
    } finally {
      setReadingRows((current) => ({
        ...current,
        [id]: false,
      }));
    }
  }
  /** Xóa hình ảnh. */
  function removeImage(id, index) {
    setRows((current) =>
      current.map((row) => {
        if (row.id !== id) return row;
        const images = row.images.filter(
          (_, imageIndex) => imageIndex !== index
        );
        return {
          ...row,
          images,
          image: images[0] ?? '',
        };
      })
    );
  }
  /** Gửi. */
  function submit(event) {
    event.preventDefault();
    setFormError('');
    if (!rows.length) {
      setFormError('Hãy thêm ít nhất một biến thể.');
      return;
    }
    const candidates = rows.map((row) => {
      const candidate = {
        ...row,
      };
      delete candidate.skuEdited;
      return {
        ...candidate,
        price: row.price === '' ? '' : Number(row.price),
        salePrice:
          row.salePrice === '' || row.salePrice == null
            ? null
            : Number(row.salePrice),
        stock: row.stock === '' ? '' : Number(row.stock),
        image: row.images[0] ?? '',
      };
    });
    const nextErrors = validateVariants(
      candidates,
      existingVariants,
      product.id
    );
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setFormError('Vui lòng kiểm tra các trường được đánh dấu.');
      return;
    }
    onAdd(candidates);
  }
  /** Thêm matrix. */
  function addMatrix() {
    const matrixRows = createVariantMatrix(
      product,
      matrixColors,
      matrixSizes,
      existingVariants,
      {
        price: matrixPrice,
        stock: matrixStock,
      }
    );
    if (!matrixRows.length) {
      setFormError('Không có tổ hợp màu và cỡ mới để thêm.');
      return;
    }
    const nextErrors = validateVariants(
      matrixRows,
      existingVariants,
      product.id
    );
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      setFormError('Vui lòng kiểm tra giá bán và tồn kho.');
      return;
    }
    onAdd(matrixRows);
  }
  return {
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
  };
}
