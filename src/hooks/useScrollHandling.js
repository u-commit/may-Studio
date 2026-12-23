import { useEffect, useState } from 'react';

/** Quản lý trạng thái và thao tác scroll handling cho component. */
export default function useScrollHandling() {
  const [scroll, setScroll] = useState({
    scrollPosition: 0,
    scrollDirection: null,
  });

  useEffect(() => {
    let frame = null;
    /** Thực hiện xử lý track scroll. */
    const trackScroll = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        const position = Math.max(0, window.scrollY);
        setScroll((previous) => {
          if (position === previous.scrollPosition) return previous;
          return {
            scrollPosition: position,
            scrollDirection: position > previous.scrollPosition ? 'down' : 'up',
          };
        });
      });
    };
    window.addEventListener('scroll', trackScroll, { passive: true });
    trackScroll();
    return () => {
      window.removeEventListener('scroll', trackScroll);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, []);

  return scroll;
}
