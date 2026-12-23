import { useEffect, useRef, useState } from 'react';
import { compressImage } from '@/utils/imageUpload';

/** Quản lý trạng thái và thao tác giao hàng bằng chứng giao hàng cho component. */
export default function useDeliveryProof(onError) {
  const [proof, setProof] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const generation = useRef(0);
  useEffect(
    () => () => {
      generation.current += 1;
    },
    []
  );
  /** Chọn. */
  async function choose(file) {
    if (!file) return;
    const current = ++generation.current;
    setBusy(true);
    setError('');
    setProof(null);
    try {
      const image = await compressImage(file);
      const takenAt = new Date().toISOString();
      const location = await new Promise((resolve) => {
        if (!navigator.geolocation) return resolve(null);
        // Thời gian chờ quyền truy cập có thể không tính vào timeout của geolocation.
        const timer = setTimeout(() => resolve(null), 6500);
        /** Thực hiện xử lý finish. */
        const finish = (value) => {
          clearTimeout(timer);
          resolve(value);
        };
        navigator.geolocation.getCurrentPosition(
          ({ coords }) =>
            finish({
              lat: coords.latitude,
              lng: coords.longitude,
              accuracy: coords.accuracy,
            }),
          () => finish(null),
          { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
        );
      });
      if (generation.current === current)
        setProof({ image, takenAt, location });
    } catch (cause) {
      if (generation.current === current) {
        setError(cause.message);
        onError(cause.message);
      }
    } finally {
      if (generation.current === current) setBusy(false);
    }
  }
  return { proof, busy, error, choose };
}
