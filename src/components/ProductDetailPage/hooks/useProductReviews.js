import { useState } from 'react';
import { getJSON, setJSON } from '@/utils/storage';
/** Lấy storage key. */
function getStorageKey(productId) {
  return `may-studio-product-reviews-${productId}`;
}
/** Đọc các đánh giá. */
function readReviews(productId) {
  try {
    const saved = getJSON(getStorageKey(productId), []);
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}
/** Quản lý trạng thái và thao tác sản phẩm các đánh giá cho component. */
export default function useProductReviews({ productId }) {
  const [reviews, setReviews] = useState(() => readReviews(productId));
  const [rating, setRating] = useState(0);
  /** Gửi đánh giá. */
  function submitReview(event) {
    event.preventDefault();
    if (!rating) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const review = {
      id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}`,
      rating,
      content: String(formData.get('review') ?? '').trim(),
      name: String(formData.get('name') ?? '').trim(),
      createdAt: new Date().toISOString(),
    };
    const nextReviews = [review, ...reviews];
    setReviews(nextReviews);
    try {
      setJSON(getStorageKey(productId), nextReviews);
    } catch {
      // Keep the submitted review visible for this page session if storage is unavailable.
    }
    form.reset();
    setRating(0);
  }
  return {
    reviews,
    rating,
    setRating,
    submitReview,
  };
}
