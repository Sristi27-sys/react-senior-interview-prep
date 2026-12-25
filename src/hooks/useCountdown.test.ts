import { act, renderHook } from '@testing-library/react';
import { useCountdown, formatDuration } from './useCountdown';

describe('useCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('counts down based on wall clock and stops at zero', () => {
    const end = Date.now() + 5000;
    const { result } = renderHook(() => useCountdown(end));
    expect(result.current.remaining).toBe(5000);
    expect(result.current.label).toBe('00:05');

    act(() => vi.advanceTimersByTime(2000));
    expect(result.current.remaining).toBe(3000);

    act(() => vi.advanceTimersByTime(10_000));
    expect(result.current.remaining).toBe(0);
    expect(result.current.isOver).toBe(true);
  });

  it('clears its interval on unmount (no leaks)', () => {
    const { unmount } = renderHook(() => useCountdown(Date.now() + 60_000));
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('formats durations', () => {
    expect(formatDuration(65_000)).toBe('01:05');
    expect(formatDuration(3_661_000)).toBe('1:01:01');
  });
});
