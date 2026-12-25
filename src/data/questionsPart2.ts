import type { Question } from './questionsPart1';

export const questionsPart2: Question[] = [
  // ───────────────────────── State Management ─────────────────────────
  {
    id: 's-1', category: 'State Management', level: 'Core',
    q: 'Redux Toolkit vs Context vs Zustand vs TanStack Query — how do you choose?',
    a: 'Separate server state from client state. Server state (cache, refetch, invalidation) → TanStack Query or RTK Query. Global client state with complex updates, devtools and middleware → Redux Toolkit. Small global state → Zustand/Context. Low-frequency values (theme, auth user) → Context.',
  },
  {
    id: 's-2', category: 'State Management', level: 'Core',
    q: 'Why Redux Toolkit over classic Redux?',
    a: 'Less boilerplate: createSlice generates actions + reducers, Immer allows “mutating” syntax safely, configureStore adds devtools and serializability/immutability checks, createAsyncThunk standardises async, createEntityAdapter normalises collections, RTK Query handles data fetching and caching.',
  },
  {
    id: 's-3', category: 'State Management', level: 'Advanced',
    q: 'What are memoised selectors and why do they matter?',
    a: 'createSelector (Reselect) caches the result for the same inputs. useSelector re-renders when the returned reference changes, so a selector that filters/maps would return a new array every time and re-render on every store update. Memoising returns the same reference until inputs change — I used this for portfolio views.',
    code: "const selectVisible = createSelector(\n  [selectAllDevices, selectFilter],\n  (devices, f) => devices.filter(d => f.status === 'all' || d.status === f.status),\n);",
  },
  {
    id: 's-4', category: 'State Management', level: 'Advanced',
    q: 'How do you normalise state and why?',
    a: 'Store collections as {ids: [], entities: {id: item}} (createEntityAdapter). Benefits: O(1) lookups/updates (crucial for real-time device status), no duplication, easy relations by id, simpler reducers.',
  },
  {
    id: 's-5', category: 'State Management', level: 'Advanced',
    q: 'How do you implement optimistic updates with rollback?',
    a: 'Apply the change immediately on pending, remember the previous value, send the request, confirm on success, restore on failure and show an error. RTK Query: onQueryStarted with updateQueryData + patchResult.undo(). React 19: useOptimistic. See the Device console reboot and auction bids in this project.',
  },
  {
    id: 's-6', category: 'State Management', level: 'Core',
    q: 'Where should state live? (lifting state, colocation)',
    a: 'As close as possible to where it’s used (colocation); lift it to the nearest common parent only when siblings need it; go global only for truly app-wide state. URL is state too — filters, pagination and tabs belong in query params for shareable links.',
  },
  {
    id: 's-7', category: 'State Management', level: 'Advanced',
    q: 'How do you handle real-time updates in a Redux app?',
    a: 'A middleware or a custom hook owns the socket, dispatches normalised actions (deviceStatusChanged) and batches high-frequency events. With RTK Query, use onCacheEntryAdded to open the socket and updateCachedData to patch the cache. Throttle/batch to avoid dispatch storms.',
  },

  // ───────────────────────── Real-time ─────────────────────────
  {
    id: 'rt-1', category: 'Real-time', level: 'Advanced',
    q: 'Walk me through your Kafka → browser pipeline.',
    a: 'RFID readers publish tag-location events to Kafka (Avro/Protobuf with a schema registry). A backend service (Spring Boot) consumes the topic, decodes, optionally aggregates/filters by site, and pushes to subscribed browser clients over WebSockets. The React app uses a custom hook to subscribe, batch updates per animation frame and render on the floor map.',
    points: [
      'Back-pressure: server-side throttling/coalescing per tag, client-side rAF batching.',
      'Clients subscribe per site/floor so they only receive relevant events.',
    ],
  },
  {
    id: 'rt-2', category: 'Real-time', level: 'Core',
    q: 'WebSocket vs Socket.IO vs SSE vs polling.',
    a: 'WebSocket: full-duplex, low overhead, you build reconnect/rooms yourself. Socket.IO: adds auto-reconnect, rooms, acks, fallbacks (not wire-compatible with plain WS). SSE: server → client only over HTTP, auto-reconnect, simple. Long-polling: fallback when nothing else works. I used raw WS for high-volume tags and Socket.IO for device status.',
  },
  {
    id: 'rt-3', category: 'Real-time', level: 'Advanced',
    q: 'How do you implement reliable reconnects?',
    a: 'Detect close codes (1000 = normal, don’t reconnect), exponential backoff with jitter (avoid thundering herd), max retries then “failed” state with manual retry, heartbeat ping/pong to detect half-open connections, re-subscribe and re-sync (fetch snapshot via REST, then apply deltas) after reconnect, and show connection status in the UI.',
  },
  {
    id: 'rt-4', category: 'Real-time', level: 'Advanced',
    q: 'How do you authenticate WebSockets?',
    a: 'Browsers can’t set custom headers on WS, so pass a short-lived token in the first message or as a query param over WSS (or rely on secure cookies), validate on the handshake, and re-authenticate/close when the token expires. Never log tokens from query strings.',
  },
  {
    id: 'rt-5', category: 'Real-time', level: 'Expert',
    q: 'How did recording & playback work in SmartLens?',
    a: 'During recording, batched tag frames (with timestamps) were persisted (PostgreSQL: recordings, walk paths, tags/EPCs). Playback fetched frames and replayed them using timestamps on a requestAnimationFrame loop with speed controls, reusing the same rendering pipeline as live mode so performance optimisations applied to both.',
  },

  // ───────────────────────── Architecture ─────────────────────────
  {
    id: 'a-1', category: 'Architecture', level: 'Advanced',
    q: 'What are micro-frontends and how did you use Module Federation in Trifecta?',
    a: 'Independently built and deployed frontend apps composed at runtime. With Vite + Module Federation, a host (shell) loads remotes (device management, site management) via remoteEntry files, sharing singletons like react, react-dom and the auth client to avoid duplicates. Each team ships independently.',
    points: [
      'Challenges: shared dependency versions, consistent design system, cross-app communication (custom events / shared store), routing ownership, auth token sharing (Keycloak), error isolation with boundaries per remote.',
      'Trade-off: more operational complexity — only worth it for multiple teams/domains.',
    ],
  },
  {
    id: 'a-2', category: 'Architecture', level: 'Advanced',
    q: 'How do you design a reusable component library / design system?',
    a: 'Design tokens (colour, spacing, typography) → themed primitives (Button, Input) → composite components (DataTable, Modal, Wizard). Typed props extending native element props, composition/compound APIs, accessibility built in, controlled + uncontrolled modes, Storybook docs, visual + unit tests, semantic versioning and changelogs.',
  },
  {
    id: 'a-3', category: 'Architecture', level: 'Core',
    q: 'How do you structure a large React codebase?',
    a: 'Feature-based folders (features/devices with its components, hooks, slice, api, tests), shared ui/ and hooks/ layers, a typed API client layer, absolute imports, strict TypeScript, lint rules for boundaries, and colocated tests. This project follows that layout.',
  },
  {
    id: 'a-4', category: 'Architecture', level: 'Advanced',
    q: 'How did you migrate MUI v4 to v5?',
    a: 'Ran the official codemods (preset-safe), switched @material-ui/* to @mui/*, replaced makeStyles/withStyles (JSS) with the sx prop / styled() (Emotion), wrapped with StyledEngineProvider during transition, updated theme structure (palette.mode), and migrated screen by screen behind visual regression checks.',
  },
  {
    id: 'a-5', category: 'Architecture', level: 'Core',
    q: 'How do you integrate REST APIs cleanly?',
    a: 'A typed API layer (generated from OpenAPI/Swagger where possible), centralised fetch/axios instance with interceptors for auth headers, token refresh, error normalisation, retries with backoff for idempotent calls, AbortController for cancellation, and a cache layer (RTK Query / TanStack Query).',
  },

  // ───────────────────────── TypeScript ─────────────────────────
  {
    id: 'ts-1', category: 'TypeScript', level: 'Core',
    q: 'type vs interface?',
    a: 'Both describe object shapes. interface supports declaration merging and extends; type supports unions, intersections, mapped and conditional types. I use interface for public object contracts/props and type for unions and utility compositions.',
  },
  {
    id: 'ts-2', category: 'TypeScript', level: 'Advanced',
    q: 'How do you type a generic reusable component?',
    a: 'Make the component generic over its row/item type so callbacks and columns are inferred, e.g. DataTable<T> with columns: Column<T>[] and getRowId: (row: T) => Key. Consumers get full type safety without casting.',
    code: "interface Column<T> { key: string; header: string; render?: (row: T) => ReactNode }\nfunction DataTable<T>({ rows, columns }: { rows: T[]; columns: Column<T>[] }) { /* … */ }",
  },
  {
    id: 'ts-3', category: 'TypeScript', level: 'Advanced',
    q: 'Discriminated unions — a real example.',
    a: 'A union with a common literal field enables exhaustive narrowing. I modelled socket messages and async state that way so impossible states can’t be represented.',
    code: "type Msg = { type: 'tags'; payload: TagEvent[] } | { type: 'pong'; ts: number };\nfunction handle(m: Msg) {\n  switch (m.type) {\n    case 'tags': return m.payload; // narrowed\n    case 'pong': return m.ts;\n    default: { const _never: never = m; return _never; }\n  }\n}",
  },
  {
    id: 'ts-4', category: 'TypeScript', level: 'Core',
    q: 'Useful utility types you use daily?',
    a: 'Partial, Required, Pick, Omit, Record, ReturnType, Parameters, Awaited, NonNullable, plus React types: ComponentPropsWithoutRef<"button">, PropsWithChildren, Dispatch<SetStateAction<T>>.',
  },
  {
    id: 'ts-5', category: 'TypeScript', level: 'Advanced',
    q: 'unknown vs any vs never.',
    a: 'any disables type checking. unknown is the type-safe top type — you must narrow before use (great for JSON.parse / API responses with runtime validation like Zod). never is the bottom type — unreachable code and exhaustive checks.',
  },

  // ───────────────────────── Testing ─────────────────────────
  {
    id: 't-1', category: 'Testing', level: 'Core',
    q: 'What is your testing strategy for a React app?',
    a: 'Testing trophy: static types + lint at the base, many integration tests with React Testing Library (render components with store/router, interact like a user), unit tests for pure logic (reducers, selectors, utils, hooks), a few E2E tests (Playwright/Cypress) for critical flows. Run all in CI on every PR.',
  },
  {
    id: 't-2', category: 'Testing', level: 'Core',
    q: 'Why React Testing Library over Enzyme?',
    a: 'RTL tests behaviour, not implementation: query by role/label/text as users do, no access to state/instances, so refactors don’t break tests. It also nudges accessible markup (getByRole fails if roles/labels are missing).',
  },
  {
    id: 't-3', category: 'Testing', level: 'Advanced',
    q: 'How do you test custom hooks, timers and WebSockets?',
    a: 'renderHook + act for hooks; fake timers (vi/jest.useFakeTimers) to advance intervals/backoff deterministically; inject a socket factory (dependency injection) and drive a fake socket (open, message, drop) — see useWebSocket.test.ts and useCountdown.test.ts. Mock network with MSW for integration tests.',
  },
  {
    id: 't-4', category: 'Testing', level: 'Core',
    q: 'getBy vs queryBy vs findBy?',
    a: 'getBy throws if not found (assert presence). queryBy returns null (assert absence). findBy returns a promise and retries until found (async UI). Prefer getByRole with name option; use userEvent over fireEvent.',
  },

  // ───────────────────────── Security & Auth ─────────────────────────
  {
    id: 'sec-1', category: 'Security & Auth', level: 'Advanced',
    q: 'Explain the OIDC Authorization Code + PKCE flow with Keycloak.',
    a: 'The SPA redirects to Keycloak with a code_challenge (PKCE). After login Keycloak redirects back with an authorization code; the app exchanges code + code_verifier for ID/access/refresh tokens. Access tokens (short-lived JWTs) are sent as Bearer headers; refresh happens silently before expiry; logout ends the Keycloak session.',
    points: ['Roles from the token (realm/client roles) drive route guards and UI permissions — but the backend must always re-authorise.'],
  },
  {
    id: 'sec-2', category: 'Security & Auth', level: 'Core',
    q: 'Where should you store JWTs in the browser?',
    a: 'Best: httpOnly, Secure, SameSite cookies (not readable by JS → mitigates XSS token theft) with CSRF protection. Alternatively keep access tokens in memory and use refresh via httpOnly cookie. localStorage is easy but vulnerable to XSS.',
  },
  {
    id: 'sec-3', category: 'Security & Auth', level: 'Core',
    q: 'How do you prevent XSS and CSRF in React apps?',
    a: 'React escapes interpolated values by default; avoid dangerouslySetInnerHTML or sanitise with DOMPurify; validate URLs (no javascript:); set a Content-Security-Policy. CSRF: SameSite cookies, CSRF tokens, checking Origin headers; bearer tokens in headers aren’t sent automatically so are CSRF-safe.',
  },
  {
    id: 'sec-4', category: 'Security & Auth', level: 'Advanced',
    q: 'How do you implement protected routes and role-based UI?',
    a: 'A ProtectedRoute/loader checks authentication and redirects to login preserving the intended location; role checks wrap routes and components (<Can permission="device:reboot">). Token expiry triggers silent refresh or logout. UI hiding is UX only — APIs enforce authorisation.',
  },

  // ───────────────────────── Frontend System Design ─────────────────────────
  {
    id: 'sd-1', category: 'System Design', level: 'Expert',
    q: 'Design a real-time IoT dashboard showing 10k devices.',
    a: 'Requirements → API (REST snapshot + WebSocket deltas, per-site subscriptions) → state (normalised store, entity adapter) → rendering (virtualised table, canvas map, rAF batching) → resilience (reconnect, resync, offline banner) → performance budgets → security (OIDC, RBAC) → observability (RUM, error tracking) → testing & CI/CD.',
    points: ['Use RADIO framework: Requirements, Architecture, Data model, Interface (API), Optimisations.'],
  },
  {
    id: 'sd-2', category: 'System Design', level: 'Expert',
    q: 'Design an autocomplete/search component used across the company.',
    a: 'Debounce input, cancel stale requests (AbortController) so the latest query wins, cache results (LRU), keyboard navigation and ARIA combobox, highlight matches, handle loading/empty/error, min chars, server-side ranking, rate limiting, and analytics. Expose a headless hook + styled component.',
  },
  {
    id: 'sd-3', category: 'System Design', level: 'Expert',
    q: 'Design a trading/transaction workstation UI (like Anand Rathi Workstation).',
    a: 'Modular layout with lazy-loaded panels, streaming prices via WebSocket with throttled rendering, normalised order/portfolio state, optimistic order placement with server confirmation, strict form validation, audit logging, accessibility, RBAC, idle-timeout logout, and robust error/empty states.',
  },
  {
    id: 'sd-4', category: 'System Design', level: 'Advanced',
    q: 'How do you handle errors and observability in production?',
    a: 'Error boundaries per route/widget with friendly fallbacks, global handlers for unhandledrejection, normalised API errors with retry where safe, Sentry (source maps) for errors, RUM for Web Vitals, structured logs with correlation ids passed to backend, feature flags for safe rollout.',
  },

  // ───────────────────────── DevOps & Backend ─────────────────────────
  {
    id: 'd-1', category: 'DevOps & Backend', level: 'Core',
    q: 'Describe your CI/CD pipeline with Docker and GitHub Actions.',
    a: 'On PR: install (npm ci with cache) → lint → typecheck → unit/integration tests with coverage → build. On merge to main: build a multi-stage Docker image (node build → nginx serving static files with SPA fallback), tag with commit SHA, push to registry, deploy to the environment, run smoke tests. See .github/workflows/ci.yml and Dockerfile here.',
  },
  {
    id: 'd-2', category: 'DevOps & Backend', level: 'Advanced',
    q: 'You also wrote the Spring Boot backend — how did you keep contracts in sync?',
    a: 'OpenAPI/Swagger as the source of truth: backend annotations generate the spec, the frontend generates TypeScript types/clients from it, and contract tests verify both REST and WebSocket message shapes. Caffeine cached hot reads; JUnit covered services; identical contracts let us swap the Web API implementation without UI changes.',
  },
  {
    id: 'd-3', category: 'DevOps & Backend', level: 'Advanced',
    q: 'How did you design the PostgreSQL schema for recordings?',
    a: 'Tables for recordings (metadata, site, time range), walk_paths (ordered points per recording), tags/EPCs and tag_reads (recording_id, epc, x, y, rssi, ts) with composite indexes on (recording_id, ts) for playback range queries; CSV import/export via streaming; partitioning by time if volume grows.',
  },

  // ───────────────────────── Behavioural / Projects ─────────────────────────
  {
    id: 'b-1', category: 'Behavioural / Projects', level: 'Core',
    q: 'Tell me about a project you owned end to end. (STAR)',
    a: 'S: Validation of RFID automated sensing was manual and slow. T: I owned SmartLens — a tool to visualise and validate tag locations live and in playback. A: Designed the UI architecture (React 19 + TS + Konva), the WebSocket streaming hooks, 35+ REST endpoints, PostgreSQL schema, CI/CD, and later the Spring Boot backend. R: Teams validate sensing runs visually in real time; the UI stays responsive at high event rates.',
    points: ['Have numbers ready: events/sec handled, render time before/after, time saved per validation run.'],
  },
  {
    id: 'b-2', category: 'Behavioural / Projects', level: 'Core',
    q: 'Describe the hardest performance bug you fixed.',
    a: 'Live map stuttered during recording. Profiler showed every marker re-rendering per message because new objects/callbacks were created each update. I batched messages per animation frame, preserved identity for unchanged tags, memoised markers and callbacks, and split static/dynamic canvas layers. Frame drops disappeared and commit time fell well within budget.',
  },
  {
    id: 'b-3', category: 'Behavioural / Projects', level: 'Core',
    q: 'How do you mentor juniors and run code reviews?',
    a: 'Review for correctness, readability and performance with kind, specific comments that explain the why; link to docs; pair on tricky problems; create shared patterns (component library, hooks) and checklists (a11y, cleanup, tests). I celebrate improvements and gradually give ownership of features.',
  },
  {
    id: 'b-4', category: 'Behavioural / Projects', level: 'Core',
    q: 'Tell me about a disagreement with product/design.',
    a: 'Design wanted a heavy animated table for portfolio views that hurt performance. I prototyped both options, shared Profiler numbers and a lighter alternative preserving the intent (subtle transitions + pagination). We agreed on the data-backed option. Key: align on user goals, bring evidence, offer alternatives.',
  },
  {
    id: 'b-5', category: 'Behavioural / Projects', level: 'Core',
    q: 'Why are you looking for a change / what are you looking for?',
    a: 'Keep it positive: I’ve grown from feature developer to owning products end to end, and I want a role with larger scale frontend challenges — performance, architecture, design systems — and more technical leadership. Connect it to the company’s product.',
  },
  {
    id: 'b-6', category: 'Behavioural / Projects', level: 'Core',
    q: 'Questions you should ask the interviewer.',
    a: 'How are frontend architecture decisions made? What does the deployment pipeline look like? How do you measure frontend performance? What would success look like for this role in 6 months? How big is the team and how is ownership split?',
  },
];
