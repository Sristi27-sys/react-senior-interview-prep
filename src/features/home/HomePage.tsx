import { Link } from 'react-router-dom';
import { Card, PageHeader } from '../../components/ui/Primitives';

const MODULES = [
  {
    to: '/interview',
    title: '🎯 Interview Q&A bank',
    resume: 'Whole resume',
    shows: '80+ senior-level questions with model answers, categories, search, revision tracking and a random mock-interview mode.',
  },
  {
    to: '/live-map',
    title: '📡 Live RFID floor map',
    resume: 'Zebra · SmartLens',
    shows: 'WebSocket stream, custom useWebSocket (heartbeat, backoff reconnect, cleanup), rAF batching, React.memo + Profiler, record & playback.',
  },
  {
    to: '/devices',
    title: '🖥️ Device console',
    resume: 'Zebra · Fixed RFID Reader console',
    shows: 'Redux Toolkit entity adapter, async thunks with abort, optimistic updates + rollback, memoised selectors, live status feed, accessible modal.',
  },
  {
    to: '/portfolio',
    title: '📈 Portfolio view',
    resume: 'Anand Rathi · Workstation',
    shows: 'Lazy route, 5k rows, useDeferredValue search, memoised aggregates, reusable typed DataTable with sort + pagination.',
  },
  {
    to: '/onboarding',
    title: '📝 Onboarding wizard',
    resume: 'Anand Rathi · onboarding & transactions',
    shows: 'useReducer state machine, per-step validation (PAN/IFSC), a11y focus management, loading/error/success submit states.',
  },
  {
    to: '/auction',
    title: '🔨 Live auction',
    resume: 'Leewayhertz · car auction',
    shows: 'Real-time bids, drift-free countdowns, interval cleanup, functional updates, React 19 useOptimistic.',
  },
  {
    to: '/concepts',
    title: '🧪 Concepts lab',
    resume: 'Hooks / memoisation / React 19',
    shows: 'Stale closures, memo + useCallback, useTransition, error boundaries, use() + Suspense.',
  },
  {
    to: '/coding',
    title: '💻 Machine coding',
    resume: 'Practical rounds',
    shows: 'Autocomplete, infinite scroll, file tree, tabs, star rating + 12 JS utilities (debounce, LRU, promise pool…) with tests.',
  },
];

const PLAN = [
  ['Day 1', 'JavaScript deep dive', 'Event loop, closures, this, prototypes, promises. Rewrite utils.ts from memory.'],
  ['Day 2', 'React internals & hooks', 'Reconciliation, Fiber, keys, effects lifecycle, custom hooks. Concepts lab.'],
  ['Day 3', 'Performance', 'Live map demo + Profiler, memoisation trade-offs, code-splitting, Web Vitals, virtualisation.'],
  ['Day 4', 'State & data', 'Redux Toolkit / RTK Query vs Context vs Zustand vs TanStack Query. Device console.'],
  ['Day 5', 'Architecture', 'Micro-frontends (Module Federation), design systems, auth (OIDC/JWT), real-time, CI/CD.'],
  ['Day 6', 'Machine coding', 'Two timed builds (60 min each): autocomplete + one from the list. Write tests.'],
  ['Day 7', 'Behavioural & projects', 'STAR stories for every resume bullet; frontend system-design mock; revise weak Q&A.'],
];

export default function HomePage() {
  return (
    <div className="page">
      <PageHeader
        title="Senior React Interview Prep (6.4 yrs)"
        subtitle="Every module here is a working mini-version of a project on your resume. Run it, break it, explain it."
      />

      <Card title="🎤 Your 60-second intro (practise out loud)">
        <p className="intro">
          “I'm a frontend-focused engineer with about 6.4 years building React and TypeScript applications for enterprise IoT,
          RFID and fintech. At Zebra I own SmartLens end to end — a React 19 + TypeScript + Konva floor-map tool that streams
          Kafka RFID events over WebSockets, where I focused heavily on render performance with memoisation and profiling. I've
          also built micro-frontends with Module Federation and Keycloak auth, set up CI/CD with Docker and GitHub Actions,
          and even wrote the matching Spring Boot backend. Before that at Anand Rathi I built a shared component library and
          onboarding/transaction flows for a wealth platform and mentored juniors. I enjoy owning features from design to
          production and making complex real-time UIs feel fast.”
        </p>
      </Card>

      <div className="grid-2">
        {MODULES.map((m) => (
          <Link key={m.to} to={m.to} className="card module-card">
            <h2 className="card-title">{m.title}</h2>
            <p className="badge badge-info">{m.resume}</p>
            <p>{m.shows}</p>
          </Link>
        ))}
      </div>

      <Card title="🗓️ 7-day preparation plan">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">Focus</th>
                <th scope="col">Do this</th>
              </tr>
            </thead>
            <tbody>
              {PLAN.map(([d, f, t]) => (
                <tr key={d}>
                  <td>{d}</td>
                  <td>
                    <strong>{f}</strong>
                  </td>
                  <td>{t}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
