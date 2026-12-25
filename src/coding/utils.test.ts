import {
  EventEmitter,
  LRUCache,
  curry,
  debounce,
  deepClone,
  deepEqual,
  flatten,
  get,
  memoize,
  promiseAll,
  retry,
  runWithConcurrency,
  throttle,
} from './utils';
import { mergeTags } from '../features/livemap/mergeTags';

describe('timing utils', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('debounce fires once after the quiet period with latest args', () => {
    const fn = vi.fn();
    const d = debounce(fn, 100);
    d(1);
    d(2);
    d(3);
    vi.advanceTimersByTime(99);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledOnce();
    expect(fn).toHaveBeenCalledWith(3);
  });

  it('throttle fires leading + trailing', () => {
    const fn = vi.fn();
    const t = throttle(fn, 100);
    t('a');
    t('b');
    t('c');
    expect(fn).toHaveBeenCalledWith('a');
    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenLastCalledWith('c');
  });
});

describe('async utils', () => {
  it('promiseAll preserves order and rejects fast', async () => {
    await expect(promiseAll([Promise.resolve(1), 2, new Promise((r) => setTimeout(() => r(3), 5))])).resolves.toEqual([1, 2, 3]);
    await expect(promiseAll([Promise.resolve(1), Promise.reject(new Error('x'))])).rejects.toThrow('x');
    await expect(promiseAll([])).resolves.toEqual([]);
  });

  it('runWithConcurrency never exceeds the limit', async () => {
    let active = 0;
    let peak = 0;
    const tasks = Array.from({ length: 8 }, (_, i) => async () => {
      active++;
      peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 5));
      active--;
      return i;
    });
    expect(await runWithConcurrency(tasks, 3)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(peak).toBe(3);
  });

  it('retry eventually succeeds', async () => {
    let n = 0;
    const result = await retry(async () => {
      if (++n < 3) throw new Error('fail');
      return 'ok';
    }, 3, 1);
    expect(result).toBe('ok');
    expect(n).toBe(3);
  });
});

describe('object utils', () => {
  it('deepClone handles nested, dates, maps and cycles', () => {
    const src: Record<string, unknown> = { a: [1, { b: 2 }], d: new Date(0), m: new Map([['k', { v: 1 }]]) };
    src.self = src;
    const c = deepClone(src);
    expect(c).not.toBe(src);
    expect(c.a).toEqual([1, { b: 2 }]);
    expect(c.a).not.toBe(src.a);
    expect((c.d as Date).getTime()).toBe(0);
    expect(c.self).toBe(c);
  });

  it('deepEqual', () => {
    expect(deepEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] })).toBe(true);
    expect(deepEqual({ a: 1 }, { a: 2 })).toBe(false);
    expect(deepEqual(NaN, NaN)).toBe(true);
  });

  it('flatten with depth', () => {
    expect(flatten([1, [2, [3, [4]]]])).toEqual([1, 2, 3, 4]);
    expect(flatten([1, [2, [3, [4]]]], 1)).toEqual([1, 2, [3, [4]]]);
  });

  it('curry and memoize', () => {
    const add = curry((a: number, b: number, c: number) => a + b + c);
    expect(add(1)(2)(3)).toBe(6);
    expect(add(1, 2)(3)).toBe(6);
    const slow = vi.fn((n: number) => n * 2);
    const fast = memoize(slow);
    fast(2);
    fast(2);
    expect(slow).toHaveBeenCalledOnce();
  });

  it('get by path', () => {
    expect(get({ a: { b: [{ c: 5 }] } }, 'a.b[0].c')).toBe(5);
    expect(get({}, 'x.y', 'def')).toBe('def');
  });
});

describe('EventEmitter & LRU', () => {
  it('on / off / once / emit', () => {
    const e = new EventEmitter();
    const h = vi.fn();
    const o = vi.fn();
    const off = e.on('x', h);
    e.once('x', o);
    e.emit('x', 1);
    e.emit('x', 2);
    off();
    e.emit('x', 3);
    expect(h).toHaveBeenCalledTimes(2);
    expect(o).toHaveBeenCalledOnce();
  });

  it('LRU evicts least recently used', () => {
    const c = new LRUCache<string, number>(2);
    c.set('a', 1);
    c.set('b', 2);
    c.get('a');
    c.set('c', 3);
    expect(c.get('b')).toBeUndefined();
    expect(c.get('a')).toBe(1);
    expect(c.size).toBe(2);
  });
});

describe('mergeTags (structural sharing)', () => {
  const t = (epc: string, x: number) => ({ epc, x, y: 0, rssi: -50, ts: 0 });
  it('returns the same reference when nothing changed', () => {
    const prev = { a: t('a', 1) };
    expect(mergeTags(prev, [t('a', 1)])).toBe(prev);
  });
  it('keeps identity of unchanged tags', () => {
    const prev = { a: t('a', 1), b: t('b', 1) };
    const next = mergeTags(prev, [t('a', 2)]);
    expect(next).not.toBe(prev);
    expect(next.b).toBe(prev.b);
    expect(next.a.x).toBe(2);
  });
});
