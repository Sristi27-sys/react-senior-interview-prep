import { useDeferredValue, useMemo, useState } from 'react';
import { api } from '../../api/mockApi';
import { useAsync } from '../../hooks/useAsync';
import type { Holding } from '../../types';
import { DataTable, type Column } from '../../components/ui/DataTable';
import { Card, PageHeader, Spinner, TalkingPoints } from '../../components/ui/Primitives';
import { Button } from '../../components/ui/Button';

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export default function PortfolioPage() {
  const { status, data, error, reload } = useAsync((signal) => api.getHoldings(signal), []);
  const [query, setQuery] = useState('');
  const [sector, setSector] = useState('all');
  // Keeps typing responsive: filtering 5k rows renders at lower priority.
  const deferredQuery = useDeferredValue(query);
  const isStale = query !== deferredQuery;

  const holdings = data ?? [];
  const sectors = useMemo(() => [...new Set(holdings.map((h) => h.sector))].sort(), [holdings]);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return holdings.filter(
      (h) => (sector === 'all' || h.sector === sector) && (!q || h.symbol.toLowerCase().includes(q) || h.name.toLowerCase().includes(q)),
    );
  }, [holdings, deferredQuery, sector]);

  const summary = useMemo(() => {
    let invested = 0;
    let current = 0;
    for (const h of filtered) {
      invested += h.qty * h.avgPrice;
      current += h.qty * h.ltp;
    }
    return { invested, current, pnl: current - invested, pct: invested ? ((current - invested) / invested) * 100 : 0 };
  }, [filtered]);

  const columns = useMemo<Column<Holding>[]>(
    () => [
      { key: 'symbol', header: 'Symbol', sortValue: (h) => h.symbol, render: (h) => <strong>{h.symbol}</strong> },
      { key: 'sector', header: 'Sector', sortValue: (h) => h.sector },
      { key: 'qty', header: 'Qty', align: 'right', sortValue: (h) => h.qty },
      { key: 'avgPrice', header: 'Avg', align: 'right', sortValue: (h) => h.avgPrice, render: (h) => h.avgPrice.toFixed(2) },
      { key: 'ltp', header: 'LTP', align: 'right', sortValue: (h) => h.ltp, render: (h) => h.ltp.toFixed(2) },
      {
        key: 'pnl',
        header: 'P&L',
        align: 'right',
        sortValue: (h) => (h.ltp - h.avgPrice) * h.qty,
        render: (h) => {
          const v = (h.ltp - h.avgPrice) * h.qty;
          return <span className={v >= 0 ? 'ok' : 'danger'}>{inr.format(v)}</span>;
        },
      },
    ],
    [],
  );

  return (
    <div className="page">
      <PageHeader
        title="📈 Portfolio View (5,000 holdings)"
        subtitle="Data-heavy view: lazy-loaded route, AbortController fetch, useDeferredValue search, memoised aggregates, paginated table."
        resumeLine="Improved load and render times of data-heavy portfolio views with lazy-loaded routes, memoized Redux selectors and paginated tables."
      />

      {status === 'loading' && !data && <Spinner label="Fetching holdings…" />}
      {status === 'error' && (
        <div role="alert" className="alert alert-danger">
          {error.message} <Button onClick={reload}>Retry</Button>
        </div>
      )}

      {data && (
        <>
          <div className="kpis">
            <div className="kpi">
              <span className="kpi-value">{inr.format(summary.invested)}</span>
              <span className="kpi-label">Invested</span>
            </div>
            <div className="kpi">
              <span className="kpi-value">{inr.format(summary.current)}</span>
              <span className="kpi-label">Current value</span>
            </div>
            <div className={`kpi ${summary.pnl >= 0 ? 'kpi-ok' : 'kpi-danger'}`}>
              <span className="kpi-value">{inr.format(summary.pnl)}</span>
              <span className="kpi-label">P&amp;L ({summary.pct.toFixed(2)}%)</span>
            </div>
          </div>
          <Card title="Holdings">
            <div className="toolbar">
              <input type="search" placeholder="Search symbol / name" aria-label="Search holdings" value={query} onChange={(e) => setQuery(e.target.value)} />
              <select aria-label="Sector" value={sector} onChange={(e) => setSector(e.target.value)}>
                <option value="all">All sectors</option>
                {sectors.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <Button variant="ghost" onClick={reload}>
                ⟳ Refresh
              </Button>
            </div>
            <div style={{ opacity: isStale ? 0.6 : 1, transition: 'opacity .2s' }}>
              <DataTable rows={filtered} columns={columns} getRowId={(h) => h.id} pageSize={15} />
            </div>
          </Card>
        </>
      )}

      <TalkingPoints
        points={[
          'Route is React.lazy + Suspense → its JS is only downloaded when the user visits (check the Network tab).',
          'useDeferredValue lets the input update urgently while the expensive filter renders as a low-priority, interruptible update.',
          'Aggregates (invested / P&L) computed with useMemo in a single O(n) pass, only when the filtered list changes.',
          'Pagination keeps the DOM small (15 rows). For infinite scrolling I would use windowing (react-window / TanStack Virtual).',
          'AbortController in useAsync prevents race conditions and state updates after unmount.',
          'Server-side pagination/sorting is the right call once data grows beyond what the client should download.',
        ]}
      />
    </div>
  );
}
