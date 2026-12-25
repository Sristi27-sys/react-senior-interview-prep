import { useEffect, useState } from 'react';

export function formatDuration(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/**
 * Drift-free countdown: remaining time is derived from Date.now() on every
 * tick instead of decrementing a counter (setInterval is not precise and is
 * throttled in background tabs). Interval is always cleared on cleanup.
 */
export function useCountdown(endTime: number, tickMs = 250) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (endTime <= Date.now()) return;
    const id = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= endTime) clearInterval(id);
    }, tickMs);
    return () => clearInterval(id);
  }, [endTime, tickMs]);

  const remaining = Math.max(0, endTime - now);
  return { remaining, isOver: remaining === 0, label: formatDuration(remaining) };
}
