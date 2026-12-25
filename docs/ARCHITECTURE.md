# Architecture Notes — React Senior Interview Prep

This document explains **how the project is built** and **why**. Each section links a decision to an interview talking point.

---

## 1. Goals

| Goal | How it's met |
|---|---|
| Demonstrate senior-level React patterns from a 6.4-year resume | Each page is a mini version of a real project (SmartLens, RFID console, Workstation, car auction) |
| Run with zero backend | Mock REST layer (`src/api/mockApi.ts`) and mock WebSocket server (`src/realtime/MockSocket.ts`) |
| Production-quality engineering | Strict TypeScript, 34 tests, code splitting, accessibility, Docker, CI |
| Interview revision | 88-question bank, talking points on every page, machine-coding drills |

## 2. Tech stack

| Layer | Choice | Reason |
|---|---|---|
| UI | React 19 | Actions, `useActionState`, `useOptimistic`, `use()` |
| Language | TypeScript 5 (strict) | Type-safe props, discriminated unions for messages/state |
| Build | Vite 6 | Fast dev server, ESM, Rollup chunking |
| Routing | React Router 7 | Nested layouts, lazy routes, protected routes |
| Global state | Redux Toolkit 2 + react-redux 9 | Entity adapter, thunks, memoised selectors, devtools |
| Local / shared UI state | `useState`, `useReducer`, Context | Colocation; Context only for low-frequency values (theme, auth) |
| Testing | Vitest + React Testing Library + user-event + jsdom | Behaviour-focused tests, fake timers |
| Delivery | Docker (multi-stage, nginx) + GitHub Actions | Reproducible builds, SPA fallback, cached assets |

## 3. High-level architecture

```mermaid
flowchart TD
  subgraph Browser
    Main["main.tsx: StrictMode + Redux Provider + Router + Theme + Auth"]
    App["App.tsx: routes (React.lazy)"]
    Layout["Layout: sidebar + ErrorBoundary + Suspense + Outlet"]
    Pages["Feature pages (lazy chunks)"]
    UI["components/ui: Button, Modal, DataTable, FormFields, ErrorBoundary"]
    Hooks["hooks: useWebSocket, useCountdown, useAsync, useDebounce, useLocalStorage"]
    Store["Redux store: devicesSlice"]
    Ctx["Context: ThemeContext, AuthContext"]
  end
  subgraph "Simulated backend"
    API["mockApi.ts (REST: latency, abort, failures)"]
    WS["MockSocket.ts (WebSocket: tag stream, ping/pong, drops)"]
  end

  Main --> App --> Layout --> Pages
  Pages --> UI
  Pages --> Hooks
  Pages --> Store
  Pages --> Ctx
  Store --> API
  Hooks --> API
  Hooks --> WS
```

In production, the simulated backend would be replaced by the real Spring Boot Web API (REST + WebSocket) fed by Kafka.

## 4. Folder structure (feature-based)

```
src/
  main.tsx                 app bootstrap & providers
  App.tsx                  route table, lazy imports
  types.ts                 shared domain types (Device, TagEvent, ServerMessage, Holding, Bid)
  api/mockApi.ts           fake REST API
  realtime/MockSocket.ts   fake WebSocket server
  context/                 ThemeContext, AuthContext
  store/                   configureStore factory, devicesSlice, typed hooks
  hooks/                   reusable custom hooks (+ tests)
  components/
    layout/                Layout, ProtectedRoute
    ui/                    design-system primitives (+ tests)
  features/<feature>/      one folder per page, with its components, logic and tests
  coding/                  JS utility drills (+ tests)
  data/                    interview question bank
  test/setup.ts            jest-dom matchers
docs/                      architecture & module notes
```

**Why feature folders?** Code that changes together lives together. Shared code goes up into `components/ui` and `hooks` only when it's reused.

## 5. Routing & code splitting

- Every page except Login and Home is loaded with `React.lazy(() => import(...))`, so each one becomes its own JS chunk. The build output shows separate files like `LiveMapPage-*.js` and `InterviewPage-*.js`.
- `vite.config.ts` uses `manualChunks` to split out `vendor` (react, router) and `redux`, so app releases don't invalidate the cached library code.
- The `Layout` component wraps `<Outlet/>` in `<Suspense>` (shows a loading state while a chunk downloads) and an `<ErrorBoundary key={pathname}>`. The key resets the boundary when you navigate, so one crashed page doesn't break the rest of the app.
- `ProtectedRoute` sends logged-out users to `/login` and remembers where they were going in `state.from`.

## 6. State management strategy

```mermaid
flowchart LR
  A["Is it server data?"] -->|yes| B["Redux thunk / useAsync (prod: RTK Query / TanStack Query)"]
  A -->|no| C["Needed app-wide?"]
  C -->|"yes, changes rarely"| D["Context (theme, auth)"]
  C -->|"yes, changes often / complex"| E["Redux Toolkit slice"]
  C -->|no| F["useState / useReducer in the component"]
```

| State | Where | Why |
|---|---|---|
| Devices list, filters, loading/error | Redux `devicesSlice` | Normalised entities, frequent live updates, memoised selectors |
| Theme, auth session | Context (memoised `value`) | Rarely changes; memoising avoids re-rendering every consumer |
| Live tag positions | `useState` in LiveMapPage + refs for buffers | Very frequent updates kept local to one page; refs avoid extra renders |
| Wizard data/errors/step | `useReducer` | Many fields change together; pure reducer is easy to unit-test |
| Revised questions, theme | `useLocalStorage` | Kept across reloads |

### devicesSlice details

- `createEntityAdapter` stores devices as `{ ids, entities }`, so updating one device by id is O(1). This matters for a live status feed.
- `fetchDevices` is a `createAsyncThunk` that receives an `AbortSignal`. The page calls `promise.abort()` in its effect cleanup, and the reducer ignores `meta.aborted` so a cancelled request doesn't show as an error.
- **Optimistic reboot:** on `pending` it saves the old status in `rollback[id]` and sets `rebooting`; on `fulfilled` it upserts the result; on `rejected` it restores the old status.
- Selectors (`selectFilteredDevices`, `selectStatusCounts`, `selectSites`) use `createSelector`, so they return the same reference until their inputs change and components don't re-render needlessly.
- `useDeviceStatusFeed` reads `store.getState()` through `useAppStore()`. This gives the interval fresh state without subscribing the component, so there's no stale closure and no extra renders.

## 7. Real-time data flow (Live RFID Map)

```mermaid
sequenceDiagram
  participant S as MockSocket (Kafka to WS gateway in prod)
  participant H as useWebSocket hook
  participant P as LiveMapPage
  participant R as React render
  S->>H: onopen
  H->>H: start heartbeat (ping every N ms)
  S->>H: message {type:'tags', payload:[...]}
  H->>P: onMessage(msg) via latest-ref
  P->>P: push into bufferRef, schedule rAF once
  Note over P: many messages per frame are batched
  P->>R: rAF flush: setTags(prev => mergeTags(prev, batch))
  R->>R: only changed TagMarkers re-render (React.memo)
  S--xH: onclose code 1006 (drop)
  H->>H: backoff = min(base*2^n, max) + jitter
  H->>S: reconnect
```

Key techniques:

1. **The `useWebSocket` hook** (`src/hooks/useWebSocket.ts`)
   - **Latest-ref pattern:** `onMessage` and `socketFactory` are stored in refs that a layout effect updates, so changing the handler never tears down the socket.
   - **Heartbeat:** sends a ping every `heartbeatMs` and shows the measured latency from the pong.
   - **Reconnect:** exponential backoff with jitter, up to `maxRetries`, then a `failed` status. Close code 1000 counts as an intentional close, so it doesn't reconnect.
   - **Cleanup:** sets a `disposed` flag, clears timers, nulls the socket handlers and closes with code 1000.
   - **Testable by design:** the socket factory is injected, so tests drive a `FakeSocket`.
2. **Frame batching.** Messages go into a ref buffer and are flushed with one `requestAnimationFrame`, so there are at most ~60 state updates per second however chatty the stream is.
3. **Structural sharing** (`mergeTags.ts`). Tags that didn't change keep the same object, and if nothing changed the function returns `prev` itself so React skips the update entirely.
4. **Memoisation.** `TagMarker` is wrapped in `React.memo`, `onSelect` uses `useCallback`, and `visibleTags` uses `useMemo`. A UI toggle lets you compare with memo off.
5. **Measurement.** `<Profiler onRender>` collects commits per second and average commit time, and a render counter shows how many markers re-render.
6. **Record & playback.** Recording keeps a snapshot frame plus the batched frames. Playback replays them through the same `mergeTags` path, so the same optimisations apply.

Production notes: switch to Canvas (Konva layers) for 10k+ tags, decode Avro/Protobuf in a Web Worker, subscribe per site/floor, and on reconnect fetch a REST snapshot before applying deltas again.

## 8. Authentication flow (simulated OIDC)

```mermaid
sequenceDiagram
  participant U as User
  participant L as LoginPage (useActionState)
  participant A as AuthContext
  participant SS as sessionStorage
  U->>L: submit form (React 19 form action)
  L->>A: login(email, password)
  A->>A: create fake JWT {sub, roles, exp}
  A->>SS: store token
  A-->>L: resolved, navigate(from)
  A->>A: setTimeout(logout, exp - now)
```

- The token is decoded on load and discarded if it has expired.
- It auto-logs out exactly when the token expires.
- In production, use Keycloak's **Authorization Code + PKCE** flow, keep tokens in httpOnly cookies or in memory, refresh silently, and have the backend enforce RBAC. Hiding UI elements is only a UX measure.

## 9. Component library (`components/ui`)

| Component | Design decisions |
|---|---|
| `Button` | Extends `ComponentPropsWithoutRef<'button'>`; variants; `loading` sets `aria-busy` and disables the button; `type="button"` by default |
| `Modal` | Portal; `role="dialog"` + `aria-modal`; Esc to close; focus trap; initial focus and focus restore; body scroll lock; `onClose` kept in a latest-ref |
| `DataTable<T>` | Generic, so columns and row types are inferred; sortable columns with `aria-sort`; pagination; current page is derived (clamped) instead of synced with an effect |
| `TextField` / `SelectField` | `useId` for `htmlFor`, `aria-invalid`, `aria-describedby` pointing to the hint and error; errors use `role="alert"` |
| `ErrorBoundary` | Class component (no hook equivalent); optional `fallback(error, reset)` render prop |
| `Badge`, `Card`, `Spinner`, `PageHeader`, `TalkingPoints` | Small presentational primitives |

## 10. Feature module internals

| Feature | Key patterns |
|---|---|
| **Portfolio** | `useAsync` (AbortController, reload), `useDeferredValue` search with a stale indicator, a single-pass `useMemo` aggregate, 5k deterministic rows (seeded PRNG) |
| **Onboarding** | Pure `wizardReducer` (change/next/back/goto/submit*), a declarative validator per field, `focusToken` to focus the first invalid field, step heading focused when the step changes |
| **Auction** | `useCountdown` computes remaining time from `Date.now()` (no drift); competing bids via an interval with cleanup; `useOptimistic` + `useTransition` for the user's bid; `key` includes `endsAt` so a restart remounts the lot |
| **Concepts Lab** | Stale-closure counter, memo vs useCallback, `useTransition` with a deliberately slow list, local error boundary, `use(promise)` with Suspense |
| **Machine Coding** | ARIA combobox autocomplete (debounce + abort + cache + keyboard), IntersectionObserver infinite scroll, recursive tree, roving-tabindex tabs, star rating, progress bar |
| **Interview Q&A** | Question data split into two modules; `memo` items; `useDeferredValue` search; `useLocalStorage` progress; mock mode using the shared `Modal` |

## 11. Performance techniques used

- Route-level and vendor code splitting.
- Frame batching for high-frequency events.
- Structural sharing so `React.memo` works.
- `useMemo` / `useCallback` used where the Profiler shows a benefit.
- Memoised Redux selectors.
- `useDeferredValue` / `useTransition` to keep input responsive.
- Pagination to keep the DOM small.
- Derived state instead of syncing effects.
- `key` resets instead of prop-to-state effects.
- Debounced search into Redux.

## 12. Testing strategy

| Test file | Type | What it proves |
|---|---|---|
| `hooks/useWebSocket.test.ts` | Hook + fake timers | connect, message routing, pong filtering, heartbeat, backoff reconnect, give-up after max retries, clean unmount with no leaked timers |
| `hooks/useCountdown.test.ts` | Hook + fake timers | drift-free countdown, stops at 0, interval cleared on unmount |
| `store/devicesSlice.test.ts` | Reducer / selectors | normalisation, aborted vs failed requests, live updates, optimistic rollback, selector memoisation (same reference) |
| `components/ui/DataTable.test.tsx` | Component (RTL) | pagination, asc/desc sorting, `aria-sort`, empty state |
| `features/onboarding/OnboardingPage.test.tsx` | Reducer + integration | validation, accessible error description, focus management, step navigation |
| `coding/utils.test.ts` | Unit | debounce, throttle, promiseAll, concurrency pool, retry, deepClone (cycles), deepEqual, flatten, curry, memoize, EventEmitter, LRU, `get`, `mergeTags` |

Principles: query the way a user would (`getByRole`, `getByLabelText`), use fake timers for anything time-based, inject dependencies (socket factory, store factory `makeStore`), and keep logic in pure functions so it can be unit-tested.

## 13. Build, CI/CD and deployment

```mermaid
flowchart LR
  PR["Push / PR"] --> CI["GitHub Actions"]
  CI --> I["npm ci (cached)"] --> T["typecheck"] --> U["vitest"] --> B["vite build"] --> Art["upload dist artifact"]
  B -->|main only| D["docker buildx (multi-stage)"]
  D --> Img["image: node build to nginx:alpine"]
```

- **Dockerfile:** stage 1 runs `npm ci && npm run build` on `node:22-alpine`; stage 2 copies `dist` into `nginx:alpine`, with a healthcheck.
- **nginx.conf:** `try_files ... /index.html` so client-side routes work on refresh; `/assets/` cached for 1 year as immutable (hashed filenames); `index.html` served with no-cache; gzip enabled.
- **CI:** concurrency groups cancel superseded runs; the Docker job runs only on `main` and uses the GHA layer cache.

## 14. Trade-offs & decisions (mini-ADRs)

| Decision | Alternative | Why this choice |
|---|---|---|
| SVG for the floor map | Canvas / Konva | Easy to inspect and make accessible for ~150 tags; Canvas is the next step past a few thousand |
| Redux only for devices | Redux for everything | Shows "right tool per state"; avoids over-globalising |
| Hand-written `useAsync` | TanStack Query / RTK Query | Shows the fundamentals (abort, races); production would use a library |
| Controlled wizard inputs + reducer | React Hook Form + Zod | Shows the state-machine reasoning; RHF + Zod is the production choice |
| Fake JWT in sessionStorage | httpOnly cookie | No backend here; the docs and code comments call out the secure option |
| Mock socket in the browser | Real Node WS server | Zero-setup demo; the hook is transport-agnostic via the factory |

## 15. Possible extensions

- Replace the mocks with MSW, or a real Node/Spring Boot backend.
- Add RTK Query with `onCacheEntryAdded` for socket-driven cache updates.
- Konva canvas renderer and a Web Worker decoder for the live map.
- Module Federation shell with two remotes (devices, sites), as in Trifecta.
- Storybook for `components/ui`, Playwright E2E, Lighthouse CI budgets.
- React Compiler, then remove manual memoisation and compare Profiler results.
