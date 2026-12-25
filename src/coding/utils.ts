/**
 * Classic machine-coding / JS round utilities. Each is covered by tests in
 * utils.test.ts — practise re-writing them from scratch without looking.
 */

export function debounce<A extends unknown[]>(fn: (...args: A) => void, wait: number) {
  let t: ReturnType<typeof setTimeout> | undefined;
  const debounced = (...args: A) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
  debounced.cancel = () => clearTimeout(t);
  return debounced;
}

/** Leading + trailing throttle. */
export function throttle<A extends unknown[]>(fn: (...args: A) => void, wait: number) {
  let last = 0;
  let trailing: ReturnType<typeof setTimeout> | undefined;
  let pendingArgs: A | null = null;
  return (...args: A) => {
    const now = Date.now();
    const remaining = wait - (now - last);
    if (remaining <= 0) {
      clearTimeout(trailing);
      trailing = undefined;
      last = now;
      fn(...args);
    } else {
      pendingArgs = args;
      trailing ??= setTimeout(() => {
        last = Date.now();
        trailing = undefined;
        if (pendingArgs) fn(...pendingArgs);
        pendingArgs = null;
      }, remaining);
    }
  };
}

export function promiseAll<T>(items: (T | PromiseLike<T>)[]): Promise<Awaited<T>[]> {
  return new Promise((resolve, reject) => {
    const results: Awaited<T>[] = new Array(items.length);
    let done = 0;
    if (items.length === 0) return resolve(results);
    items.forEach((item, i) => {
      Promise.resolve(item).then((v) => {
        results[i] = v as Awaited<T>;
        if (++done === items.length) resolve(results);
      }, reject);
    });
  });
}

/** Run async tasks with at most `limit` in flight (e.g. bulk device firmware updates). */
export async function runWithConcurrency<T>(tasks: (() => Promise<T>)[], limit: number): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let next = 0;
  const worker = async () => {
    while (next < tasks.length) {
      const i = next++;
      results[i] = await tasks[i]();
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}

export async function retry<T>(fn: () => Promise<T>, retries = 3, baseDelayMs = 100): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (retries <= 0) throw e;
    await new Promise((r) => setTimeout(r, baseDelayMs));
    return retry(fn, retries - 1, baseDelayMs * 2);
  }
}

export function deepClone<T>(value: T, seen = new WeakMap<object, unknown>()): T {
  if (value === null || typeof value !== 'object') return value;
  if (value instanceof Date) return new Date(value.getTime()) as T;
  if (value instanceof Map) return new Map([...value].map(([k, v]) => [k, deepClone(v, seen)])) as T;
  if (value instanceof Set) return new Set([...value].map((v) => deepClone(v, seen))) as T;
  if (seen.has(value)) return seen.get(value) as T; // circular refs
  const out: Record<PropertyKey, unknown> = Array.isArray(value) ? ([] as unknown as Record<PropertyKey, unknown>) : {};
  seen.set(value, out);
  for (const key of Reflect.ownKeys(value)) {
    out[key] = deepClone((value as Record<PropertyKey, unknown>)[key], seen);
  }
  return out as T;
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

export function flatten(arr: unknown[], depth = Infinity): unknown[] {
  return arr.reduce<unknown[]>(
    (acc, v) => (Array.isArray(v) && depth > 0 ? acc.concat(flatten(v, depth - 1)) : (acc.push(v), acc)),
    [],
  );
}

export function curry(fn: (...args: any[]) => any) {
  const curried = (...args: unknown[]): any =>
    args.length >= fn.length ? fn(...args) : (...more: unknown[]) => curried(...args, ...more);
  return curried;
}

export function memoize<A extends unknown[], R>(fn: (...args: A) => R, keyFn: (...args: A) => string = (...a) => JSON.stringify(a)) {
  const cache = new Map<string, R>();
  return (...args: A): R => {
    const key = keyFn(...args);
    if (!cache.has(key)) cache.set(key, fn(...args));
    return cache.get(key)!;
  };
}

type Handler = (...args: any[]) => void;
export class EventEmitter {
  private events = new Map<string, Set<Handler>>();
  on(event: string, handler: Handler) {
    if (!this.events.has(event)) this.events.set(event, new Set());
    this.events.get(event)!.add(handler);
    return () => this.off(event, handler); // unsubscribe fn
  }
  once(event: string, handler: Handler) {
    const off = this.on(event, (...args) => {
      off();
      handler(...args);
    });
    return off;
  }
  off(event: string, handler: Handler) {
    this.events.get(event)?.delete(handler);
  }
  emit(event: string, ...args: unknown[]) {
    [...(this.events.get(event) ?? [])].forEach((h) => h(...args));
  }
}

/** LRU cache using Map insertion order (same idea as Caffeine's eviction on the backend). */
export class LRUCache<K, V> {
  private map = new Map<K, V>();
  constructor(private capacity: number) {}
  get(key: K): V | undefined {
    if (!this.map.has(key)) return undefined;
    const v = this.map.get(key)!;
    this.map.delete(key);
    this.map.set(key, v);
    return v;
  }
  set(key: K, value: V) {
    this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size > this.capacity) this.map.delete(this.map.keys().next().value as K);
  }
  get size() {
    return this.map.size;
  }
}

/** Get nested value by path: get(obj, 'a.b[0].c'). */
export function get(obj: unknown, path: string, fallback?: unknown): unknown {
  const keys = path.replace(/\[(\w+)\]/g, '.$1').split('.').filter(Boolean);
  let cur: unknown = obj;
  for (const k of keys) {
    if (cur == null) return fallback;
    cur = (cur as Record<string, unknown>)[k];
  }
  return cur === undefined ? fallback : cur;
}
