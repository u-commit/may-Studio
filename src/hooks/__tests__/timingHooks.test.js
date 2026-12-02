import { act, renderHook } from '@testing-library/react';
import useCountdown from '../useCountdown';
import useScrollHandling from '../useScrollHandling';

test('đếm ngược ngừng timer khi hết hạn và dọn timer khi unmount', () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-12-02T00:00:00Z'));
  const { result, unmount } = renderHook(() =>
    useCountdown('2026-12-02T00:00:02Z')
  );
  expect(result.current.Secs).toBe(2);
  act(() => jest.advanceTimersByTime(1000));
  expect(result.current.Secs).toBe(1);
  act(() => jest.advanceTimersByTime(1000));
  expect(result.current).toEqual({});
  expect(jest.getTimerCount()).toBe(0);
  unmount();
});

test('đếm ngược đổi mốc thời gian và hủy timer đang chạy khi unmount', () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-12-02T00:00:00Z'));
  const { result, rerender, unmount } = renderHook(
    ({ target }) => useCountdown(target),
    {
      initialProps: { target: '2026-12-02T00:00:02Z' },
    }
  );
  rerender({ target: '2026-12-02T00:01:00Z' });
  expect(jest.getTimerCount()).toBe(1);
  act(() => jest.advanceTimersByTime(1000));
  expect(result.current.Secs).toBe(59);
  unmount();
  expect(jest.getTimerCount()).toBe(0);
});

test('cuộn nhiều lần trong một khung hình chỉ lên lịch một lần', () => {
  let callback;
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((work) => {
    callback = work;
    return 42;
  });
  const cancel = jest.spyOn(window, 'cancelAnimationFrame');
  const originalScrollY = window.scrollY;
  window.scrollY = 150;
  const { result, unmount } = renderHook(useScrollHandling);
  for (let index = 0; index < 10; index += 1) {
    act(() => window.dispatchEvent(new Event('scroll')));
  }
  expect(window.requestAnimationFrame).toHaveBeenCalledTimes(1);
  act(() => callback());
  expect(result.current).toEqual({
    scrollPosition: 150,
    scrollDirection: 'down',
  });
  window.scrollY = 100;
  act(() => window.dispatchEvent(new Event('scroll')));
  act(() => callback());
  expect(result.current.scrollDirection).toBe('up');
  act(() => window.dispatchEvent(new Event('scroll')));
  unmount();
  expect(cancel).toHaveBeenCalledWith(42);
  window.scrollY = originalScrollY;
});
