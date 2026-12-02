import useProductGallery from '../../hooks/useProductGallery.js';
import { FiZoomIn, FiX } from 'react-icons/fi';
import Button from '@components/Button/Button';
import styles from './styles.module.scss';
const {
  container,
  mainImage,
  thumbnails,
  thumbnail,
  placeholder,
  zoomButton,
  zoomOverlay,
  zoomDialog,
  zoomedImage,
  closeZoomButton,
} = styles;
function ProductGallery({ images, name, featuredImage }) {
  const {
    setManualActiveImage,
    activeImage,
    zoomOpen,
    setZoomOpen,
    moveZoomOrigin,
  } = useProductGallery({
    images,
    featuredImage,
  });
  return (
    <div className={container}>
      <div className={mainImage}>
        {activeImage ? (
          <img src={activeImage} alt={name} onMouseMove={moveZoomOrigin} />
        ) : (
          <span className={placeholder}>MÂY STUDIO</span>
        )}
        {activeImage && (
          <Button
            type='button'
            variant='icon'
            className={zoomButton}
            content={<FiZoomIn aria-hidden='true' />}
            onClick={() => setZoomOpen(true)}
            aria-label='Phóng to ảnh sản phẩm'
          />
        )}
      </div>
      {images.length > 1 && (
        <div className={thumbnails} aria-label='Ảnh sản phẩm'>
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type='button'
              className={thumbnail}
              onClick={() => setManualActiveImage(image)}
              aria-label={`Xem ảnh ${index + 1}`}
              aria-pressed={activeImage === image}
            >
              <img src={image} alt='' />
            </button>
          ))}
        </div>
      )}
      {zoomOpen && activeImage && (
        <div className={zoomOverlay} onClick={() => setZoomOpen(false)}>
          <div
            className={zoomDialog}
            role='dialog'
            aria-modal='true'
            aria-label={`Ảnh phóng to: ${name}`}
            onClick={(event) => event.stopPropagation()}
          >
            <Button
              type='button'
              variant='icon'
              className={closeZoomButton}
              content={<FiX aria-hidden='true' />}
              onClick={() => setZoomOpen(false)}
              aria-label='Đóng ảnh phóng to'
            />
            <img className={zoomedImage} src={activeImage} alt={name} />
          </div>
        </div>
      )}
    </div>
  );
}
export default ProductGallery;
