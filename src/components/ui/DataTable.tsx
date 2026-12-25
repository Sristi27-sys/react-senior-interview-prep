import { useMemo, useState, type ReactNode } from 'react';

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
  /** Provide to make the column sortable. */
  sortValue?: (row: T) => string | number;
  align?: 'left' | 'right' | 'center';
}

export interface DataTableProps<T> {
  rows: T[];
  columns: Column<T>[];
  getRowId: (row: T) => string | number;
  pageSize?: number;
  caption?: string;
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
}

type SortState = { key: string; dir: 'asc' | 'desc' } | null;

/**
 * Generic, typed, reusable table (the kind of component that goes into a
 * shared component library): client-side sorting + pagination, a11y aria-sort.
 */
export function DataTable<T>({
  rows,
  columns,
  getRowId,
  pageSize = 10,
  caption,
  emptyMessage = 'No records found',
  onRowClick,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState>(null);
  const [page, setPage] = useState(1);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const get = columns.find((c) => c.key === sort.key)?.sortValue;
    if (!get) return rows;
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const va = get(a);
      const vb = get(b);
      return (va < vb ? -1 : va > vb ? 1 : 0) * dir;
    });
  }, [rows, columns, sort]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  // Derived state instead of a syncing useEffect: clamp page when rows shrink.
  const current = Math.min(page, totalPages);
  const pageRows = sorted.slice((current - 1) * pageSize, current * pageSize);

  const toggleSort = (key: string) => {
    setSort((s) => (!s || s.key !== key ? { key, dir: 'asc' } : s.dir === 'asc' ? { key, dir: 'desc' } : null));
    setPage(1);
  };

  return (
    <div className="table-wrap">
      <table className="table">
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c) => {
              const active = sort?.key === c.key;
              const ariaSort = active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none';
              return (
                <th key={c.key} scope="col" aria-sort={c.sortValue ? ariaSort : undefined} style={{ textAlign: c.align }}>
                  {c.sortValue ? (
                    <button type="button" className="th-sort" onClick={() => toggleSort(c.key)}>
                      {c.header}{' '}
                      <span aria-hidden="true">{active ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}</span>
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {pageRows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="empty">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            pageRows.map((row) => (
              <tr
                key={getRowId(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={onRowClick ? 'clickable' : undefined}
              >
                {columns.map((c) => (
                  <td key={c.key} style={{ textAlign: c.align }}>
                    {c.render ? c.render(row) : String((row as unknown as Record<string, unknown>)[c.key] ?? '')}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
      <Pagination page={current} totalPages={totalPages} total={sorted.length} onChange={setPage} />
    </div>
  );
}

function Pagination({ page, totalPages, total, onChange }: { page: number; totalPages: number; total: number; onChange: (p: number) => void }) {
  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="muted">{total.toLocaleString()} rows</span>
      <div className="pagination-controls">
        <button type="button" className="btn btn-ghost" onClick={() => onChange(1)} disabled={page === 1} aria-label="First page">
          «
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => onChange(page - 1)} disabled={page === 1} aria-label="Previous page">
          ‹
        </button>
        <span aria-live="polite">
          Page {page} of {totalPages}
        </span>
        <button type="button" className="btn btn-ghost" onClick={() => onChange(page + 1)} disabled={page === totalPages} aria-label="Next page">
          ›
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => onChange(totalPages)} disabled={page === totalPages} aria-label="Last page">
          »
        </button>
      </div>
    </nav>
  );
}
