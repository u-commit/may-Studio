import { useEffect, useState } from 'react';
export default function useProductGallery({ images, featuredImage }) {
  const [manualActiveImage, setManualActiveImage] = useState('');
  const activeImage =
    manualActiveImage && images.includes(manualActiveImage)
      ? manualActiveImage
      : featuredImage || images[0] || '';
  const [zoomOpen, setZoomOpen] = useState(false);
  function moveZoomOrigin(event) {
    const bounds = event.currentTarget.parentElement.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * 100;
    const y = ((event.clientY - bounds.top) / bounds.height) * 100;
    event.currentTarget.style.setProperty('--zoom-x', `${x}%`);
    event.currentTarget.style.setProperty('--zoom-y', `${y}%`);
  }
  useEffect(() => {
    if (!zoomOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setZoomOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [zoomOpen]);
  return {
    setManualActiveImage,
    activeImage,
    zoomOpen,
    setZoomOpen,
    moveZoomOrigin,
  };
}
