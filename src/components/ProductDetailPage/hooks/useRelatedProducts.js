import { useMemo, useRef } from 'react';
import {
  getShopCategoryName,
  getShopProductId,
} from '@components/ShopPage/hooks/shopHelpers';

/** Quản lý trạng thái và thao tác related danh sách sản phẩm cho component. */
export default function useRelatedProducts(product, products) {
  const trackRef = useRef(null);
  const relatedProducts = useMemo(() => {
    const seen = new Set([getShopProductId(product)]);
    const category = getShopCategoryName(product);
    const sameCategory = [];
    const remaining = [];
    for (const item of products) {
      const id = getShopProductId(item);
      if (seen.has(id)) continue;
      seen.add(id);
      const group =
        category && getShopCategoryName(item) === category
          ? sameCategory
          : remaining;
      group.push(item);
    }
    return [...sameCategory, ...remaining].slice(0, 8);
  }, [product, products]);

  /** Cuộn. */
  function scroll(direction) {
    const track = trackRef.current;
    track?.scrollBy({
      left: direction * track.clientWidth,
      behavior: 'smooth',
    });
  }

  return { trackRef, relatedProducts, scroll };
}
