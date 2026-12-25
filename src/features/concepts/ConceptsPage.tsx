import { Suspense, use, useCallback, useEffect, useMemo, useRef, useState, useTransition, memo } from 'react';
import { Card, PageHeader, Spinner, TalkingPoints } from '../../components/ui/Primitives';
import { Button } from '../../components/ui/Button';
import { ErrorBoundary } from '../../components/ui/ErrorBoundary';
import { sleep } from '../../api/mockApi';

/* 1. Stale closure ------------------------------------------------------- */
function StaleClosureDemo() {
  const [buggy, setBuggy] = useState(0);
  const [fixed, setFixed] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    // BUG: `buggy` is captured from the render when the effect ran → always 0 + 1.
    const a = setInterval(() => setBuggy(buggy + 1), 500);
    // FIX: functional updater always receives latest state.
    const b = setInterval(() => setFixed((f) => f + 1), 500);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  return (
    <Card title="1 · Stale closure in setInterval">
      <div className="row">
        <div className="kpi kpi-danger">
          <span className="kpi-value">{buggy}</span>
          <span className="kpi-label">setCount(count + 1)</span>
        </div>
        <div className="kpi kpi-ok">
          <span className="kpi-value">{fixed}</span>
          <span className="kpi-label">setCount(c =&gt; c + 1)</span>
        </div>
      </div>
      <Button onClick={() => setRunning((r) => !r)}>{running ? 'Stop' : 'Start'} intervals</Button>
      <p className="muted small">The left counter is stuck at 1 because the interval closes over the first render's value.</p>
    </Card>
  );
}

/* 2. useTransition -------------------------------------------------------- */
const BIG_LIST = Array.from({ length: 20000 }, (_, i) => `Item ${i} · ${(i * 2654435761) % 1000}`);

const SlowList = memo(function SlowList({ query }: { query: string }) {
  const items = BIG_LIST.filter((x) => x.includes(query)).slice(0, 300);
  const start = performance.now();
  while (performance.now() - start < 30) {
    /* artificially slow render */
  }
  return (
    <ul className="scroll-list">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
});

function TransitionDemo() {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [useT, setUseT] = useState(true);
  const [isPending, startTransition] = useTransition();
  return (
    <Card title="2 · useTransition keeps input responsive">
      <label className="switch">
        <input type="checkbox" checked={useT} onChange={(e) => setUseT(e.target.checked)} /> Wrap list update in startTransition
      </label>
      <input
        aria-label="Filter big list"
        placeholder="Type quickly…"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (useT) startTransition(() => setQuery(e.target.value));
          else setQuery(e.target.value);
        }}
      />
      {isPending && <span className="muted small"> rendering…</span>}
      <SlowList query={query} />
    </Card>
  );
}

/* 3. Error boundary --------------------------------------------------------- */
function Bomb() {
  const [explode, setExplode] = useState(false);
  if (explode) throw new Error('💥 Render error thrown by <Bomb/>');
  return (
    <Button variant="danger" onClick={() => setExplode(true)}>
      Throw during render
    </Button>
  );
}

function ErrorBoundaryDemo() {
  return (
    <Card title="3 · Error boundary with reset">
      <ErrorBoundary
        fallback={(err, reset) => (
          <div role="alert" className="alert alert-danger">
            Caught: {err.message} <Button onClick={reset}>Reset</Button>
          </div>
        )}
      >
        <Bomb />
      </ErrorBoundary>
      <p className="muted small">Only this card's subtree is replaced; the rest of the page keeps working.</p>
    </Card>
  );
}

/* 4. React 19 use() + Suspense ------------------------------------------------- */
async function fetchQuote(): Promise<string> {
  await sleep(1200);
  const quotes = [
    'Make it work, make it right, make it fast. — Kent Beck',
    'Premature optimization is the root of all evil. — Donald Knuth',
    'Simplicity is prerequisite for reliability. — Edsger Dijkstra',
  ];
  return quotes[Math.floor(Math.random() * quotes.length)];
}

function Quote({ promise }: { promise: Promise<string> }) {
  const quote = use(promise); // suspends until resolved
  return <blockquote className="resume-line">{quote}</blockquote>;
}

function UseHookDemo() {
  // The promise must be created outside render (here: in state/event) - never inline in render.
  const [promise, setPromise] = useState(fetchQuote);
  return (
    <Card title="4 · React 19 use(promise) + Suspense">
      <Suspense fallback={<Spinner label="Suspended…" />}>
        <Quote promise={promise} />
      </Suspense>
      <Button variant="secondary" onClick={() => setPromise(fetchQuote())}>
        Fetch another
      </Button>
    </Card>
  );
}

/* 5. useRef vs useState & memo/useCallback ------------------------------------- */
const Child = memo(function Child({ onClick, label }: { onClick: () => void; label: string }) {
  const renders = useRef(0);
  renders.current++;
  return (
    <Button variant="ghost" onClick={onClick}>
      {label} · rendered {renders.current}×
    </Button>
  );
});

function MemoDemo() {
  const [count, setCount] = useState(0);
  const clicks = useRef(0);
  const unstable = () => (clicks.current += 1);
  const stable = useCallback(() => (clicks.current += 1), []);
  const expensive = useMemo(() => {
    let s = 0;
    for (let i = 0; i < 1e6; i++) s += i;
    return s;
  }, []);
  return (
    <Card title="5 · memo + useCallback + useRef">
      <p>
        Parent renders: <strong>{count}</strong> · ref clicks (no re-render): {clicks.current} · memoised value: {expensive}
      </p>
      <div className="row">
        <Button onClick={() => setCount((c) => c + 1)}>Re-render parent</Button>
        <Child onClick={unstable} label="Inline fn" />
        <Child onClick={stable} label="useCallback fn" />
      </div>
      <p className="muted small">Both children are memo()'d, but only the one with a stable callback skips re-rendering.</p>
    </Card>
  );
}

export default function ConceptsPage() {
  return (
    <div className="page">
      <PageHeader title="🧪 React Concepts Lab" subtitle="Small, interactive demos of questions interviewers love to ask. Explain each one out loud." />
      <div className="grid-2">
        <StaleClosureDemo />
        <MemoDemo />
        <TransitionDemo />
        <ErrorBoundaryDemo />
        <UseHookDemo />
      </div>
      <TalkingPoints
        points={[
          'Stale closures: functions capture values from the render they were created in; fix with functional updates, correct deps or a ref.',
          'memo only helps if props are referentially stable → pair it with useCallback/useMemo; React Compiler automates this.',
          'useRef holds mutable values that survive renders without causing them (timers, DOM nodes, latest callbacks).',
          'Concurrent rendering: startTransition / useDeferredValue mark updates as interruptible so urgent input stays smooth.',
          'Error boundaries catch render errors only; use try/catch for events and async code.',
          'use() reads promises/context in render and integrates with Suspense; promises must be cached, not created during render.',
        ]}
      />
    </div>
  );
}
