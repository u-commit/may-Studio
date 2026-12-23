import { useEffect, useState } from 'react';

/** Tính time left. */
function calculateTimeLeft(targetDate) {
  const difference = new Date(targetDate).getTime() - Date.now();
  if (!(difference > 0)) return {};

  return {
    Days: Math.floor(difference / 86400000),
    Hours: Math.floor((difference / 3600000) % 24),
    Mins: Math.floor((difference / 60000) % 60),
    Secs: Math.floor((difference / 1000) % 60),
  };
}

/** Quản lý trạng thái và thao tác countdown cho component. */
export default function useCountdown(targetDate) {
  const [timeLeft, setTimeLeft] = useState(() => calculateTimeLeft(targetDate));

  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = calculateTimeLeft(targetDate);
      setTimeLeft(next);
      if (!Object.keys(next).length) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [targetDate]);

  return timeLeft;
}
