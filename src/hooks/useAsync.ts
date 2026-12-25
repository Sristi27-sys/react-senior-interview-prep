import { useCallback, useEffect, useLayoutEffect, useRef, useState, type DependencyList } from 'react';

type AsyncState<T> =
  | { status: 'loading'; data?: T; error?: undefined }
  | { status: 'success'; data: T; error?: undefined }
  | { status: 'error'; data?: T; error: Error };

/**
 * Generic data-fetching hook with AbortController cancellation (prevents
 * race conditions when deps change quickly and avoids setState after unmount).
 * In production you'd typically reach for TanStack Query / RTK Query.
 */
export function useAsync<T>(fn: (signal: AbortSignal) => Promise<T>, deps: DependencyList) {
  const [state, setState] = useState<AsyncState<T>>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);
  const fnRef = useRef(fn);
  // Latest-ref pattern: update in a layout effect (runs before effects), never during render.
  useLayoutEffect(() => {
    fnRef.current = fn;
  });

  useEffect(() => {
    const controller = new AbortController();
    setState((s) => ({ status: 'loading', data: s.data }));
    fnRef.current(controller.signal).then(
      (data) => !controller.signal.aborted && setState({ status: 'success', data }),
      (error: Error) => !controller.signal.aborted && setState({ status: 'error', error }),
    );
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  return { ...state, reload };
}
