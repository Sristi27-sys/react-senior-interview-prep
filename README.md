# ⚛️ React Senior Interview Prep (6.4 yrs)

A hands-on React 19 + TypeScript project. Each module is a small working version of a project from the resume (Zebra SmartLens / RFID console, Anand Rathi Workstation, Leewayhertz auction). It also includes an **88-question interview bank** and a **machine-coding practice** area.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173  (login: any email + 4+ char password)
npm test           # 34 unit/integration tests (Vitest + React Testing Library)
npm run build      # typecheck + production build
docker build -t react-prep . && docker run -p 8080:80 react-prep
```

## Modules → resume mapping

| Route | Resume line | What you can demo & explain |
|---|---|---|
| `/interview` | Whole resume | 88 Q&As (JS, React, Hooks, Performance, State, Real-time, Micro-frontends, TS, Testing, Auth, System Design, DevOps, Behavioural), revision tracking, mock-interview mode |
| `/live-map` | Zebra · SmartLens | `useWebSocket` (heartbeat, backoff reconnect, cleanup), rAF batching, structural sharing, `React.memo` on/off, `<Profiler>` stats, record & playback |
| `/devices` | Zebra · Fixed RFID Reader console | Redux Toolkit entity adapter, `createAsyncThunk` + abort, optimistic reboot + rollback, `createSelector`, live status feed, accessible modal |
| `/portfolio` | Anand Rathi · data-heavy views | Lazy route, 5k rows, `useDeferredValue`, memoised aggregates, generic typed `DataTable` |
| `/onboarding` | Anand Rathi · onboarding flows | `useReducer` wizard state machine, PAN/IFSC validation, a11y focus management, async submit states |
| `/auction` | Leewayhertz · car auction | Drift-free countdown, interval cleanup, functional updates, React 19 `useOptimistic` |
| `/concepts` | Hooks / memoisation | Stale closures, memo + useCallback, `useTransition`, error boundary, `use()` + Suspense |
| `/coding` | Machine-coding rounds | Autocomplete (debounce + abort + ARIA), infinite scroll, file tree, tabs, star rating, 12 JS utilities |
| login | Keycloak / JWT | `useActionState` form, fake JWT with expiry + auto-logout, protected routes |

Also: route-level code splitting, Error Boundary per route, Context (theme/auth) with memoised values, dark mode, Dockerfile (multi-stage + nginx SPA fallback) and a GitHub Actions CI workflow.

## Architecture Notes

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for full architecture notes, Mermaid diagrams (component tree, state strategy, WebSocket data flow, auth flow, CI/CD), trade-offs, and testing strategy.

## Project structure

```
src/
  api/mockApi.ts            fake REST layer (latency, abort, failures)
  realtime/MockSocket.ts    fake WebSocket server streaming RFID tags
  hooks/                    useWebSocket, useCountdown, useDebounce, useAsync, useLocalStorage (+ tests)
  store/                    Redux Toolkit store, devicesSlice (+ tests), typed hooks
  context/                  ThemeContext, AuthContext
  components/ui/            Button, Modal, DataTable (+ tests), FormFields, ErrorBoundary, primitives
  features/                 one folder per page (live map, devices, portfolio, onboarding, auction…)
  coding/utils.ts           debounce, throttle, promiseAll, promise pool, retry, deepClone, LRU… (+ tests)
  data/questions*.ts        interview question bank
```

## How to prepare with this repo

1. **Explain each page out loud.** Every page has a "🎤 Interview talking points" box.
2. **Break things.** Turn off `React.memo` on the live map, turn on "Flaky network", simulate server errors, and explain what happens.
3. **Rewrite from scratch.** Delete a function in `src/coding/utils.ts` or a hook, then rebuild it until `npm test` passes.
4. **Mock interviews.** Use 🎲 on `/interview`. Answer for 90 seconds before you reveal the model answer.
5. **Follow the 7-day plan** on the dashboard.
