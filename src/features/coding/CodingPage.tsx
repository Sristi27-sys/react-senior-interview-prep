import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Card, PageHeader, TalkingPoints } from '../../components/ui/Primitives';
import { useDebounce } from '../../hooks/useDebounce';
import { sleep } from '../../api/mockApi';
import { Button } from '../../components/ui/Button';

/* ---- Exercise 1: Autocomplete / typeahead (most common machine-coding round) ---- */
const CITIES = [
  'Agra', 'Ahmedabad', 'Allahabad', 'Amritsar', 'Bangalore', 'Bhopal', 'Bhubaneswar', 'Chandigarh', 'Chennai', 'Coimbatore',
  'Dehradun', 'Delhi', 'Faridabad', 'Ghaziabad', 'Goa', 'Greater Noida', 'Gurgaon', 'Guwahati', 'Hyderabad', 'Indore',
  'Jaipur', 'Jodhpur', 'Kanpur', 'Kochi', 'Kolkata', 'Lucknow', 'Ludhiana', 'Madurai', 'Mangalore', 'Mumbai', 'Mysore',
  'Nagpur', 'Nashik', 'Noida', 'Patna', 'Pune', 'Raipur', 'Ranchi', 'Surat', 'Thane', 'Udaipur', 'Vadodara', 'Varanasi',
];

const cache = new Map<string, string[]>();
async function searchCities(q: string, signal: AbortSignal): Promise<string[]> {
  if (cache.has(q)) return cache.get(q)!;
  await sleep(300 + Math.random() * 400, signal); // random latency → exposes race conditions
  const res = CITIES.filter((c) => c.toLowerCase().includes(q.toLowerCase())).slice(0, 8);
  cache.set(q, res);
  return res;
}

function Highlight({ text, query }: { text: string; query: string }) {
  const i = text.toLowerCase().indexOf(query.toLowerCase());
  if (i < 0 || !query) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  );
}

function Autocomplete() {
  const [value, setValue] = useState('');
  const [results, setResults] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [chosen, setChosen] = useState<string | null>(null);
  const q = useDebounce(value.trim(), 250);
  const listId = 'city-listbox';

  useEffect(() => {
    if (!q) {
      setResults([]);
      return;
    }
    const ctrl = new AbortController(); // cancel stale requests → latest query always wins
    setLoading(true);
    searchCities(q, ctrl.signal)
      .then((r) => {
        setResults(r);
        setActive(-1);
      })
      .catch(() => {})
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
  }, [q]);

  const select = (c: string) => {
    setChosen(c);
    setValue(c);
    setOpen(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      select(results[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <Card title="1 · Autocomplete (debounce + abort + cache + keyboard + ARIA combobox)">
      <div className="combo">
        <input
          role="combobox"
          aria-expanded={open && results.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `city-${active}` : undefined}
          aria-label="Search city"
          placeholder="Search Indian city…"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
        />
        {loading && <span className="muted small combo-loading">searching…</span>}
        {open && results.length > 0 && (
          <ul id={listId} role="listbox" className="combo-list">
            {results.map((c, i) => (
              <li
                id={`city-${i}`}
                key={c}
                role="option"
                aria-selected={i === active}
                className={i === active ? 'active' : ''}
                onMouseDown={(e) => {
                  e.preventDefault();
                  select(c);
                }}
              >
                <Highlight text={c} query={q} />
              </li>
            ))}
          </ul>
        )}
      </div>
      {chosen && <p className="muted small">Selected: {chosen}</p>}
    </Card>
  );
}

/* ---- Exercise 2: Infinite scroll with IntersectionObserver ---- */
function InfiniteScroll() {
  const [items, setItems] = useState<number[]>(() => Array.from({ length: 20 }, (_, i) => i + 1));
  const [loading, setLoading] = useState(false);
  const sentinel = useRef<HTMLLIElement>(null);
  const rootRef = useRef<HTMLUListElement>(null);
  const loadingRef = useRef(false);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting || loadingRef.current) return;
        loadingRef.current = true;
        setLoading(true);
        await sleep(500);
        setItems((prev) => [...prev, ...Array.from({ length: 20 }, (_, i) => prev.length + i + 1)]);
        loadingRef.current = false;
        setLoading(false);
      },
      { root: rootRef.current, rootMargin: '100px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Card title="2 · Infinite scroll (IntersectionObserver)">
      <ul ref={rootRef} className="scroll-list">
        {items.map((i) => (
          <li key={i}>Transaction #{i}</li>
        ))}
        <li ref={sentinel} className="muted">
          {loading ? 'Loading more…' : '↓'}
        </li>
      </ul>
    </Card>
  );
}

/* ---- Exercise 3: Nested file explorer (recursion) ---- */
interface Node {
  name: string;
  children?: Node[];
}
const TREE: Node = {
  name: 'smartlens',
  children: [
    { name: 'src', children: [{ name: 'features', children: [{ name: 'livemap' }, { name: 'devices' }] }, { name: 'hooks', children: [{ name: 'useWebSocket.ts' }] }, { name: 'main.tsx' }] },
    { name: 'package.json' },
    { name: 'Dockerfile' },
  ],
};

function TreeNode({ node, depth = 0 }: { node: Node; depth?: number }) {
  const [open, setOpen] = useState(depth < 1);
  const isFolder = !!node.children;
  return (
    <li role="treeitem" aria-expanded={isFolder ? open : undefined}>
      <button type="button" className="tree-btn" onClick={() => isFolder && setOpen((o) => !o)}>
        {isFolder ? (open ? '📂' : '📁') : '📄'} {node.name}
      </button>
      {isFolder && open && (
        <ul role="group">
          {node.children!.map((c) => (
            <TreeNode key={c.name} node={c} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

/* ---- Exercise 4: Star rating + Progress bar + Tabs (quick ones) ---- */
function StarRating() {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  return (
    <div role="radiogroup" aria-label="Rating" className="stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={rating === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          onClick={() => setRating(n)}
          className={n <= (hover || rating) ? 'on' : ''}
        >
          ★
        </button>
      ))}
    </div>
  );
}

function ProgressDemo() {
  const [p, setP] = useState(0);
  const [running, setRunning] = useState(false);
  // Derived flag instead of side effects inside the state updater.
  const active = running && p < 100;
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setP((x) => Math.min(100, x + 5)), 150);
    return () => clearInterval(id);
  }, [active]);
  return (
    <div>
      <div className="progress" role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-fill" style={{ width: `${p}%` }} />
      </div>
      <div className="row">
        <Button variant="secondary" onClick={() => setRunning(true)} disabled={active || p >= 100}>
          Start upload
        </Button>
        <Button variant="ghost" onClick={() => (setP(0), setRunning(false))}>
          Reset
        </Button>
      </div>
    </div>
  );
}

const TABS = ['Overview', 'Readers', 'Antennas'];
function Tabs() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!dir) return;
    const n = (i + dir + TABS.length) % TABS.length;
    setActive(n);
    refs.current[n]?.focus();
  };
  return (
    <div>
      <div role="tablist" className="tabs" aria-label="Site sections">
        {TABS.map((t, i) => (
          <button
            key={t}
            ref={(el) => {
              refs.current[i] = el;
            }}
            role="tab"
            id={`tab-${i}`}
            aria-selected={active === i}
            aria-controls={`panel-${i}`}
            tabIndex={active === i ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {t}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${active}`} aria-labelledby={`tab-${active}`} className="tabpanel">
        {TABS[active]} content (arrow keys switch tabs - roving tabindex).
      </div>
    </div>
  );
}

const SNIPPETS = [
  'debounce / throttle', 'Promise.all / allSettled / race', 'runWithConcurrency (promise pool)', 'retry with exponential backoff',
  'deepClone (circular refs)', 'deepEqual', 'flatten(depth)', 'curry', 'memoize', 'EventEmitter (on/off/once/emit)',
  'LRU cache', 'get(obj, "a.b[0].c")',
];

export default function CodingPage() {
  const utilsCount = useMemo(() => SNIPPETS.length, []);
  return (
    <div className="page">
      <PageHeader
        title="💻 Machine Coding Round Practice"
        subtitle="Typical 45–60 min senior UI rounds. Rebuild each from scratch with a timer; focus on edge cases, a11y and cleanup."
      />
      <div className="grid-2">
        <Autocomplete />
        <InfiniteScroll />
        <Card title="3 · Recursive file explorer">
          <ul role="tree" className="tree">
            <TreeNode node={TREE} />
          </ul>
        </Card>
        <Card title="4 · Quick builds: star rating · progress bar · accessible tabs">
          <StarRating />
          <ProgressDemo />
          <Tabs />
        </Card>
        <Card title={`5 · JS utility drills (${utilsCount}) — see src/coding/utils.ts + tests`}>
          <ul className="chips">
            {SNIPPETS.map((s) => (
              <li key={s} className="chip">
                {s}
              </li>
            ))}
          </ul>
          <p className="muted small">
            Run <code>npm test</code> — every utility has unit tests. Delete an implementation and rewrite it until tests pass.
          </p>
        </Card>
      </div>
      <TalkingPoints
        points={[
          'Clarify requirements first (data source, keyboard support, mobile, error states) — interviewers grade the process.',
          'Autocomplete: debounce input, abort stale requests (race conditions), cache results, highlight match, ARIA combobox pattern.',
          'Infinite scroll: IntersectionObserver over scroll listeners; guard against duplicate loads with a ref; disconnect on cleanup.',
          'Other frequent asks: Kanban drag & drop, OTP input, nested comments, pagination, modal, toast system, Tic-Tac-Toe, image carousel, poll widget.',
          'Finish with: what you would test, how you would scale it, and trade-offs you made.',
        ]}
      />
    </div>
  );
}
