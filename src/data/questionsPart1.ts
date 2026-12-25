export type Level = 'Core' | 'Advanced' | 'Expert';

export interface Question {
  id: string;
  category: string;
  level: Level;
  q: string;
  /** Short model answer (say this first, ~30s). */
  a: string;
  /** Deeper points to add if the interviewer probes. */
  points?: string[];
  code?: string;
}

export const questionsPart1: Question[] = [
  // ───────────────────────── JavaScript ─────────────────────────
  {
    id: 'js-1', category: 'JavaScript', level: 'Core',
    q: 'Explain the event loop, microtasks and macrotasks.',
    a: 'JS runs on a single call stack. When the stack is empty, the event loop first drains the entire microtask queue (Promise callbacks, queueMicrotask, MutationObserver), then lets the browser render if needed, then takes ONE macrotask (setTimeout, I/O, UI events, MessageChannel) and repeats.',
    points: [
      'Long microtask chains can starve rendering just like long sync code.',
      'requestAnimationFrame runs before paint; requestIdleCallback when idle.',
      'React’s scheduler uses MessageChannel to yield to the browser between work chunks.',
    ],
    code: "console.log(1);\nsetTimeout(() => console.log(2));\nPromise.resolve().then(() => console.log(3));\nconsole.log(4);\n// 1 4 3 2",
  },
  {
    id: 'js-2', category: 'JavaScript', level: 'Core',
    q: 'What is a closure? Give a practical use and a pitfall.',
    a: 'A closure is a function bundled with references to the variables of the scope it was created in, so it can access them after that scope has returned. Uses: data privacy, factories, memoisation, debounce. Pitfall in React: stale closures — callbacks created in an old render keep reading old state.',
    code: "function counter() {\n  let count = 0;\n  return { inc: () => ++count, get: () => count };\n}",
  },
  {
    id: 'js-3', category: 'JavaScript', level: 'Core',
    q: 'How does `this` work? Arrow vs normal functions.',
    a: 'For normal functions `this` is decided at call time: method call → the object, plain call → undefined (strict) / globalThis, new → the new instance, call/apply/bind → explicit. Arrow functions have no own `this`; they capture it lexically from the enclosing scope, which is why they’re handy for callbacks.',
  },
  {
    id: 'js-4', category: 'JavaScript', level: 'Core',
    q: 'var vs let vs const, hoisting and the temporal dead zone.',
    a: 'var is function-scoped and hoisted with value undefined. let/const are block-scoped and hoisted but uninitialised until their declaration line (TDZ → ReferenceError if accessed). const prevents re-assignment, not mutation of the object.',
    code: "for (var i = 0; i < 3; i++) setTimeout(() => console.log(i)); // 3 3 3\nfor (let j = 0; j < 3; j++) setTimeout(() => console.log(j)); // 0 1 2",
  },
  {
    id: 'js-5', category: 'JavaScript', level: 'Advanced',
    q: 'Explain prototypal inheritance and how `class` relates to it.',
    a: 'Every object has an internal [[Prototype]] link; property lookups walk this chain. `class` is syntax sugar over constructor functions and prototypes: methods live on Constructor.prototype, `extends` sets up the prototype chain and `super` calls the parent constructor/method.',
  },
  {
    id: 'js-6', category: 'JavaScript', level: 'Core',
    q: 'Promise.all vs allSettled vs race vs any?',
    a: 'all: resolves with all values, rejects on the first rejection. allSettled: always resolves with {status, value|reason} for each. race: settles with the first settled promise. any: resolves with the first fulfilled, rejects with AggregateError if all reject.',
    points: ['Use allSettled for dashboards where partial data is OK.', 'Use race with a timeout promise to implement request timeouts (or AbortSignal.timeout).'],
  },
  {
    id: 'js-7', category: 'JavaScript', level: 'Core',
    q: 'Debounce vs throttle — where did you use each?',
    a: 'Debounce runs once after activity stops (search inputs, resize end, autosave). Throttle runs at most once per interval during activity (scroll, mousemove, live map pan/zoom). I debounced device search and throttled map viewport events.',
  },
  {
    id: 'js-8', category: 'JavaScript', level: 'Advanced',
    q: 'Shallow vs deep copy. How do you deep clone?',
    a: 'Spread/Object.assign copy one level — nested objects are shared. For deep copies use structuredClone (handles Map, Set, Date, circular refs; not functions/DOM nodes). JSON.parse(JSON.stringify()) loses Dates, undefined, Maps and fails on cycles.',
  },
  {
    id: 'js-9', category: 'JavaScript', level: 'Advanced',
    q: 'What causes memory leaks in SPAs and how do you find them?',
    a: 'Un-cleared intervals/timeouts, un-removed event listeners, open sockets/subscriptions, detached DOM nodes held in closures, growing caches/global arrays. Find them with Chrome DevTools Memory tab: take heap snapshots before/after navigating, compare, look for Detached elements and retained listeners.',
    points: ['In SmartLens I ensured every socket, rAF and interval was cleaned in effect cleanups and capped recording buffers.'],
  },
  {
    id: 'js-10', category: 'JavaScript', level: 'Core',
    q: '== vs ===, and what is Object.is?',
    a: '=== compares without type coercion; == coerces (null == undefined is true, "0" == 0 is true). Object.is is like === except NaN equals NaN and +0 !== -0. React uses Object.is to compare state and hook deps.',
  },
  {
    id: 'js-11', category: 'JavaScript', level: 'Advanced',
    q: 'What are generators, iterators and async iterators? A real use?',
    a: 'Iterators expose next() → {value, done}; generators (function*) create them lazily with yield. Async iterators (for await…of) consume streams of async values — e.g. reading a fetch ReadableStream chunk by chunk or paginated API results.',
  },
  {
    id: 'js-12', category: 'JavaScript', level: 'Core',
    q: 'Event delegation and event propagation phases?',
    a: 'Events go capture (window → target), target, then bubble (target → window). Delegation attaches one listener on a parent and uses event.target to handle many children — fewer listeners and works for dynamically added nodes. React itself delegates all events to the root container.',
  },

  // ───────────────────────── React Core ─────────────────────────
  {
    id: 'rc-1', category: 'React Core', level: 'Core',
    q: 'What is the Virtual DOM and how does reconciliation work?',
    a: 'React keeps a tree of element objects. On update it renders a new tree and diffs it with the previous one (reconciliation) using heuristics: different element type → remount subtree; same type → update props; lists matched by key. Only the minimal DOM mutations are committed.',
    points: ['Render phase is pure and interruptible (Fiber); commit phase applies DOM changes synchronously and runs layout effects.'],
  },
  {
    id: 'rc-2', category: 'React Core', level: 'Advanced',
    q: 'What is React Fiber?',
    a: 'Fiber is React’s reconciliation engine (since v16). Each component instance is a fiber node (a unit of work) linked as a tree. Work can be split, paused, prioritised (lanes) and resumed, enabling concurrent features like transitions, Suspense and time-slicing.',
  },
  {
    id: 'rc-3', category: 'React Core', level: 'Core',
    q: 'Why are keys important? Why not use the index?',
    a: 'Keys give list items stable identity across renders so React can match, move and preserve state correctly. Index keys break when items are inserted, removed or reordered — state (inputs, focus) attaches to the wrong item and causes extra work. Use a stable unique id (EPC, device id).',
    points: ['Changing a key deliberately is a clean way to reset a component’s state (I use it for auction lots).'],
  },
  {
    id: 'rc-4', category: 'React Core', level: 'Core',
    q: 'What triggers a re-render?',
    a: 'A component re-renders when its state changes, its parent re-renders (regardless of props, unless memoised), or a context it consumes changes. Props changing alone doesn’t trigger anything — the parent re-rendering does.',
  },
  {
    id: 'rc-5', category: 'React Core', level: 'Core',
    q: 'Controlled vs uncontrolled components?',
    a: 'Controlled: React state is the source of truth (value + onChange) — easy validation/formatting, more re-renders. Uncontrolled: the DOM holds the value, read via ref or FormData — fewer renders, used by React Hook Form and React 19 form actions.',
  },
  {
    id: 'rc-6', category: 'React Core', level: 'Advanced',
    q: 'What’s new in React 19 that you used?',
    a: 'Actions (async functions in transitions / <form action>), useActionState, useFormStatus, useOptimistic, the use() API for promises/context, ref as a regular prop (no forwardRef), <Context> as provider, document metadata tags, better hydration errors, and the React Compiler (opt-in auto-memoisation).',
    points: ['This project uses useActionState (login), useOptimistic (auction), use() (concepts lab).'],
  },
  {
    id: 'rc-7', category: 'React Core', level: 'Advanced',
    q: 'Explain Suspense and concurrent rendering.',
    a: 'Suspense lets a subtree “wait” for something (lazy code, data via use()/framework) and show a fallback. Concurrent rendering lets React prepare multiple versions of the UI and interrupt low-priority renders (transitions) for urgent ones (typing, clicks).',
  },
  {
    id: 'rc-8', category: 'React Core', level: 'Core',
    q: 'What are error boundaries and their limitations?',
    a: 'Class components implementing getDerivedStateFromError / componentDidCatch that catch errors during rendering, lifecycles and constructors of their children and show a fallback. They do NOT catch errors in event handlers, async code (setTimeout, promises), SSR, or in the boundary itself.',
  },
  {
    id: 'rc-9', category: 'React Core', level: 'Core',
    q: 'Portals — when and why?',
    a: 'createPortal renders children into a different DOM node (e.g. document.body) while keeping them in the React tree (context and event bubbling still work). Used for modals, tooltips, toasts to escape overflow:hidden / z-index stacking contexts.',
  },
  {
    id: 'rc-10', category: 'React Core', level: 'Advanced',
    q: 'How did you migrate class components to hooks?',
    a: 'Incrementally, leaf components first, behind tests. State → useState/useReducer; componentDidMount/DidUpdate/WillUnmount → useEffect with deps + cleanup; instance vars → useRef; HOCs/render props → custom hooks; shared state → Context or Redux hooks. I verified behaviour with RTL tests before and after.',
  },
  {
    id: 'rc-11', category: 'React Core', level: 'Advanced',
    q: 'SSR vs CSR vs SSG vs RSC — when would you choose each?',
    a: 'CSR (Vite SPA) suits authenticated dashboards like SmartLens. SSR improves first paint and SEO for public, dynamic pages. SSG pre-renders static content. React Server Components run on the server, ship zero JS for server-only parts and fetch data close to the source (Next.js App Router).',
  },
  {
    id: 'rc-12', category: 'React Core', level: 'Core',
    q: 'Composition vs inheritance; what are compound components?',
    a: 'React favours composition: pass children / render props / slots instead of extending classes. Compound components share implicit state via context (e.g. <Tabs><Tabs.List/><Tabs.Panel/></Tabs>) giving flexible, declarative APIs — common in component libraries.',
  },

  // ───────────────────────── Hooks ─────────────────────────
  {
    id: 'h-1', category: 'Hooks', level: 'Core',
    q: 'Rules of hooks and why they exist.',
    a: 'Call hooks only at the top level of React functions/custom hooks, never conditionally or in loops. React stores hook state in an ordered list per fiber; the call order must be identical on every render to match state to the right hook.',
  },
  {
    id: 'h-2', category: 'Hooks', level: 'Core',
    q: 'useEffect vs useLayoutEffect vs useInsertionEffect.',
    a: 'useEffect runs after paint (async) — data fetching, subscriptions. useLayoutEffect runs after DOM mutations but before paint — measure layout / sync DOM to avoid flicker; it blocks paint so keep it short. useInsertionEffect runs before layout effects — for CSS-in-JS libraries injecting styles.',
  },
  {
    id: 'h-3', category: 'Hooks', level: 'Core',
    q: 'Explain the useEffect cleanup and when it runs.',
    a: 'The function returned from an effect runs before the effect re-runs (with the previous render’s values) and on unmount. Use it to clear intervals, abort fetches, unsubscribe sockets, remove listeners. In StrictMode dev, React mounts → cleans up → re-mounts once to surface missing cleanups.',
    code: "useEffect(() => {\n  const ctrl = new AbortController();\n  fetch(url, { signal: ctrl.signal }).then(r => r.json()).then(setData);\n  return () => ctrl.abort();\n}, [url]);",
  },
  {
    id: 'h-4', category: 'Hooks', level: 'Advanced',
    q: 'How do you avoid stale closures in hooks?',
    a: '1) Functional state updates setX(prev => …). 2) Correct dependency arrays (lint rule). 3) Keep the latest value/callback in a ref updated in a layout effect ("latest ref" pattern) — I use this in useWebSocket so the socket isn’t recreated when the handler changes. 4) useEffectEvent (experimental) for non-reactive logic.',
  },
  {
    id: 'h-5', category: 'Hooks', level: 'Core',
    q: 'useMemo vs useCallback vs React.memo.',
    a: 'useMemo caches a computed value; useCallback caches a function reference (useMemo(() => fn)); React.memo skips re-rendering a component when props are shallow-equal. memo is only effective if object/function props are stable — hence useMemo/useCallback in the parent.',
    points: ['Don’t memoise everything: it costs memory and comparison time. Measure with the Profiler first. React Compiler can auto-memoise.'],
  },
  {
    id: 'h-6', category: 'Hooks', level: 'Core',
    q: 'useRef use cases. Why doesn’t changing a ref re-render?',
    a: 'A ref is a mutable box {current} that persists across renders; React doesn’t track it, so mutation doesn’t schedule a render. Use for DOM nodes, timer ids, previous values, latest callbacks, socket instances, render counters. Don’t read/write refs during render (except lazy init).',
  },
  {
    id: 'h-7', category: 'Hooks', level: 'Core',
    q: 'useReducer vs useState?',
    a: 'useReducer when state has multiple sub-values that change together or next state depends on complex logic (wizards, forms, state machines). The reducer is pure and testable, and dispatch is stable so it can be passed down without useCallback.',
  },
  {
    id: 'h-8', category: 'Hooks', level: 'Advanced',
    q: 'Design a custom hook you built in production.',
    a: 'useWebSocket for SmartLens: opens the socket, parses Avro/Protobuf-decoded JSON, sends heartbeat pings, detects close codes, reconnects with exponential backoff + jitter, exposes {status, retries, latency, send}, and cleans everything up on unmount. Consumers just pass onMessage.',
    points: ['See src/hooks/useWebSocket.ts and its tests in this project.'],
  },
  {
    id: 'h-9', category: 'Hooks', level: 'Advanced',
    q: 'useTransition vs useDeferredValue?',
    a: 'useTransition wraps the state update you control (startTransition(() => setQuery(v))) and gives isPending. useDeferredValue wraps a value you receive (e.g. from props) and returns a lagging version. Both mark rendering as low priority and interruptible.',
  },
  {
    id: 'h-10', category: 'Hooks', level: 'Advanced',
    q: 'What is useSyncExternalStore?',
    a: 'The official way to subscribe to external mutable stores (Redux, browser APIs, a WebSocket cache) in a concurrent-safe way, avoiding tearing. You give it subscribe and getSnapshot; react-redux’s useSelector is built on it.',
    code: "const online = useSyncExternalStore(\n  (cb) => { addEventListener('online', cb); addEventListener('offline', cb);\n    return () => { removeEventListener('online', cb); removeEventListener('offline', cb); }; },\n  () => navigator.onLine,\n);",
  },
  {
    id: 'h-11', category: 'Hooks', level: 'Core',
    q: 'You might not need an effect — examples?',
    a: 'Derive values during render instead of syncing state (filtered lists, totals). Reset state with a key instead of an effect. Handle user events in event handlers, not effects. Fetching should be in effects (with cleanup) or better in a data library. Fewer effects = fewer bugs and renders.',
  },
  {
    id: 'h-12', category: 'Hooks', level: 'Core',
    q: 'What is useId for?',
    a: 'Generates stable, unique IDs that match between server and client — for accessibility attributes like htmlFor/aria-describedby. Not for list keys.',
  },

  // ───────────────────────── Performance ─────────────────────────
  {
    id: 'p-1', category: 'Performance', level: 'Advanced',
    q: 'How did you keep the live floor map responsive under high-frequency updates?',
    a: 'Measured first with React Profiler. Then: batched socket messages and flushed once per requestAnimationFrame; preserved object identity for unchanged tags; memoised markers with React.memo and stable callbacks via useCallback; derived visible tags with useMemo; split Konva layers so static floor plans don’t redraw; moved decoding off the main thread.',
    points: ['Result: renders per frame dropped from all markers to only the changed ~15%; commit time stayed under a frame budget during recording & playback.'],
  },
  {
    id: 'p-2', category: 'Performance', level: 'Core',
    q: 'How do you profile a slow React app?',
    a: 'React DevTools Profiler (flamegraph, ranked, “why did this render”), Chrome Performance tab (long tasks, scripting vs rendering), Lighthouse / Web Vitals (LCP, INP, CLS), bundle analysis (rollup-plugin-visualizer). Reproduce, measure, fix the biggest offender, re-measure.',
  },
  {
    id: 'p-3', category: 'Performance', level: 'Core',
    q: 'Code-splitting and lazy loading strategies.',
    a: 'Route-level React.lazy + Suspense, component-level for heavy widgets (charts, editors, Konva), dynamic import() on interaction, vendor chunking (manualChunks), prefetching on hover/idle. In micro-frontends, Module Federation loads remotes at runtime with shared singletons.',
  },
  {
    id: 'p-4', category: 'Performance', level: 'Core',
    q: 'How do you render 10,000+ rows?',
    a: 'Don’t put them all in the DOM: pagination (server-side ideally) or windowing/virtualisation (react-window, TanStack Virtual) that renders only visible rows. Memoise rows, stable keys, avoid inline heavy computations, and debounce filters / use useDeferredValue.',
  },
  {
    id: 'p-5', category: 'Performance', level: 'Advanced',
    q: 'Explain Core Web Vitals and how you improved them.',
    a: 'LCP (largest content paint, <2.5s): optimise critical path, preload, compress, SSR/caching. INP (interaction to next paint, <200ms): break long tasks, transitions, less JS. CLS (<0.1): reserve space for images/ads/fonts. Measure with web-vitals in RUM, not just Lighthouse.',
  },
  {
    id: 'p-6', category: 'Performance', level: 'Advanced',
    q: 'Context causes too many re-renders — how do you fix it?',
    a: 'Memoise the provider value; split contexts by update frequency (state vs dispatch, theme vs user); move fast-changing state to a store with selectors (Redux/Zustand/useSyncExternalStore); push state down closer to where it’s used; pass components as children to avoid re-rendering them.',
  },
  {
    id: 'p-7', category: 'Performance', level: 'Advanced',
    q: 'What is the React Compiler?',
    a: 'A build-time compiler (React 19 era) that automatically memoises components and hooks by analysing data flow — effectively inserting useMemo/useCallback/memo where safe. It requires following the Rules of React (pure renders, no mutation of props/state).',
  },
  {
    id: 'p-8', category: 'Performance', level: 'Core',
    q: 'How do you reduce bundle size?',
    a: 'Analyse the bundle, tree-shake (ESM imports, sideEffects:false), replace heavy libs (moment → date-fns/dayjs), import MUI icons per-path, lazy-load rarely used routes, remove polyfills for modern targets, compress (brotli), and set long-term caching with hashed filenames.',
  },
  {
    id: 'p-9', category: 'Performance', level: 'Expert',
    q: 'When would you use Web Workers or Canvas instead of DOM/SVG?',
    a: 'Workers for CPU-heavy work off the main thread: decoding Protobuf/Avro, CSV parsing of large recordings, geometry calculations. Canvas/WebGL (Konva, PixiJS) when drawing thousands of shapes — SVG/DOM nodes become expensive beyond a few thousand elements; Konva layers let static and dynamic content redraw independently.',
  },
];
