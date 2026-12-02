import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import ShopProductCard from '@components/ShopPage/components/ShopProductCard';
import { getShopProductId } from '@components/ShopPage/hooks/shopHelpers';
import useRelatedProducts from '../../hooks/useRelatedProducts';
import styles from './styles.module.scss';
const {
  container,
  relatedHeading,
  relatedViewport,
  relatedTrack,
  relatedCard,
  relatedArrow,
  relatedPrevious,
  relatedNext,
} = styles;

function RelatedProducts({ product, products, variantsByProductId }) {
  const { trackRef, relatedProducts, scroll } = useRelatedProducts(
    product,
    products
  );

  if (relatedProducts.length === 0) return null;

  return (
    <section className={container} aria-labelledby='related-products-title'>
      <h2 id='related-products-title' className={relatedHeading}>
        SẢN PHẨM LIÊN QUAN
      </h2>
      <div className={relatedViewport}>
        {relatedProducts.length > 4 && (
          <button
            type='button'
            className={`${relatedArrow} ${relatedPrevious}`}
            onClick={() => scroll(-1)}
            aria-label='Xem các sản phẩm trước'
          >
            <FiChevronLeft aria-hidden='true' />
          </button>
        )}
        <div className={relatedTrack} ref={trackRef}>
          {relatedProducts.map((item) => (
            <div className={relatedCard} key={getShopProductId(item)}>
              <ShopProductCard
                product={item}
                variants={variantsByProductId.get(getShopProductId(item)) ?? []}
                listView={false}
              />
            </div>
          ))}
        </div>
        {relatedProducts.length > 4 && (
          <button
            type='button'
            className={`${relatedArrow} ${relatedNext}`}
            onClick={() => scroll(1)}
            aria-label='Xem các sản phẩm tiếp theo'
          >
            <FiChevronRight aria-hidden='true' />
          </button>
        )}
      </div>
    </section>
  );
}

export default RelatedProducts;
