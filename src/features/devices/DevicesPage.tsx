import { useEffect, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector, useAppStore } from '../../store/hooks';
import {
  deviceStatusChanged,
  fetchDevices,
  rebootDevice,
  searchChanged,
  selectDeviceById,
  selectFilteredDevices,
  selectSites,
  selectStatusCounts,
  siteFilterChanged,
  statusFilterChanged,
  type DevicesFilter,
} from '../../store/devicesSlice';
import { useDebounce } from '../../hooks/useDebounce';
import type { Device, DeviceStatus } from '../../types';
import { DataTable, type Column } from '../../components/ui/DataTable';
import { Badge, Card, PageHeader, Spinner, TalkingPoints, type BadgeTone } from '../../components/ui/Primitives';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

const TONE: Record<DeviceStatus, BadgeTone> = { online: 'ok', degraded: 'warn', offline: 'danger', rebooting: 'info' };

/** Simulates a Socket.IO "device:status" channel pushing live status changes into Redux. */
function useDeviceStatusFeed(enabled: boolean) {
  const dispatch = useAppDispatch();
  const store = useAppStore(); // read state imperatively without subscribing/re-rendering
  useEffect(() => {
    if (!enabled) return;
    const statuses: DeviceStatus[] = ['online', 'online', 'online', 'degraded', 'offline'];
    const id = setInterval(() => {
      const ids = store.getState().devices.ids;
      if (!ids.length) return;
      dispatch(
        deviceStatusChanged({
          id: String(ids[Math.floor(Math.random() * ids.length)]),
          status: statuses[Math.floor(Math.random() * statuses.length)],
          lastSeen: Date.now(),
        }),
      );
    }, 1200);
    return () => clearInterval(id);
  }, [enabled, dispatch, store]);
}

export default function DevicesPage() {
  const dispatch = useAppDispatch();
  const loading = useAppSelector((s) => s.devices.loading);
  const error = useAppSelector((s) => s.devices.error);
  const filter = useAppSelector((s) => s.devices.filter);
  const devices = useAppSelector(selectFilteredDevices);
  const counts = useAppSelector(selectStatusCounts);
  const sites = useAppSelector(selectSites);
  const [liveFeed, setLiveFeed] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = useAppSelector((s) => (selectedId ? selectDeviceById(s, selectedId) : undefined));

  const [search, setSearch] = useState(filter.search);
  const debouncedSearch = useDebounce(search, 300);
  useEffect(() => {
    dispatch(searchChanged(debouncedSearch));
  }, [debouncedSearch, dispatch]);

  useEffect(() => {
    const promise = dispatch(fetchDevices());
    return () => promise.abort(); // cancels the in-flight request on unmount
  }, [dispatch]);

  useDeviceStatusFeed(liveFeed && loading === 'succeeded');

  const columns = useMemo<Column<Device>[]>(
    () => [
      { key: 'id', header: 'ID', sortValue: (d) => d.id, render: (d) => <span className="mono">{d.id}</span> },
      { key: 'name', header: 'Name', sortValue: (d) => d.name },
      { key: 'site', header: 'Site', sortValue: (d) => d.site },
      { key: 'ip', header: 'IP' },
      { key: 'firmware', header: 'Firmware', sortValue: (d) => d.firmware },
      { key: 'status', header: 'Status', sortValue: (d) => d.status, render: (d) => <Badge tone={TONE[d.status]}>{d.status}</Badge> },
      { key: 'lastSeen', header: 'Last seen', sortValue: (d) => d.lastSeen, render: (d) => new Date(d.lastSeen).toLocaleTimeString() },
    ],
    [],
  );

  return (
    <div className="page">
      <PageHeader
        title="🖥️ Fixed RFID Reader Console"
        subtitle="Redux Toolkit: createEntityAdapter, createAsyncThunk (with abort), optimistic updates, memoised selectors, live status feed."
        resumeLine="Built the Fixed RFID Reader web console in React, Redux Toolkit and Material UI with Socket.IO live device status; created reusable, typed components."
      />

      <div className="kpis">
        {(Object.keys(counts) as DeviceStatus[]).map((s) => (
          <div key={s} className={`kpi kpi-${TONE[s]}`}>
            <span className="kpi-value">{counts[s]}</span>
            <span className="kpi-label">{s}</span>
          </div>
        ))}
      </div>

      <Card
        title="Devices"
        actions={
          <label className="switch">
            <input type="checkbox" checked={liveFeed} onChange={(e) => setLiveFeed(e.target.checked)} /> Live status feed
          </label>
        }
      >
        <div className="toolbar">
          <input
            type="search"
            placeholder="Search id / name / IP (debounced)"
            aria-label="Search devices"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            aria-label="Filter by status"
            value={filter.status}
            onChange={(e) => dispatch(statusFilterChanged(e.target.value as DevicesFilter['status']))}
          >
            <option value="all">All statuses</option>
            <option value="online">Online</option>
            <option value="degraded">Degraded</option>
            <option value="offline">Offline</option>
          </select>
          <select aria-label="Filter by site" value={filter.site} onChange={(e) => dispatch(siteFilterChanged(e.target.value))}>
            <option value="all">All sites</option>
            {sites.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>

        {error && (
          <div role="alert" className="alert alert-danger">
            {error}{' '}
            <Button variant="ghost" onClick={() => dispatch(fetchDevices())}>
              Retry
            </Button>
          </div>
        )}
        {loading === 'pending' ? (
          <Spinner label="Loading devices…" />
        ) : (
          <DataTable rows={devices} columns={columns} getRowId={(d) => d.id} pageSize={8} onRowClick={(d) => setSelectedId(d.id)} />
        )}
      </Card>

      <Modal open={!!selected} onClose={() => setSelectedId(null)} title={selected?.name ?? ''}>
        {selected && (
          <>
            <dl className="stats">
              <dt>ID</dt>
              <dd className="mono">{selected.id}</dd>
              <dt>Site</dt>
              <dd>{selected.site}</dd>
              <dt>IP</dt>
              <dd>{selected.ip}</dd>
              <dt>Firmware</dt>
              <dd>{selected.firmware}</dd>
              <dt>Status</dt>
              <dd>
                <Badge tone={TONE[selected.status]}>{selected.status}</Badge>
              </dd>
            </dl>
            <div className="row">
              <Button
                variant="danger"
                loading={selected.status === 'rebooting'}
                onClick={() => dispatch(rebootDevice(selected.id))}
              >
                Reboot (optimistic, 20% fails → rollback)
              </Button>
              <Button variant="secondary" onClick={() => setSelectedId(null)}>
                Close
              </Button>
            </div>
          </>
        )}
      </Modal>

      <TalkingPoints
        points={[
          'createEntityAdapter normalises devices into {ids, entities} → O(1) updates for high-frequency socket events.',
          'createSelector memoises filtered lists & counts; components only re-render when the derived result changes.',
          'Thunk promise.abort() on unmount + action.meta.aborted check avoids "error" flashes for cancelled requests.',
          'Optimistic reboot: set status to "rebooting" on pending, store previous value, roll back on rejected.',
          'useStore().getState() inside the interval reads fresh state without subscribing (no stale closure, no extra renders).',
          'Search input is local state + debounced dispatch: typing stays instant while Redux gets one update per pause.',
          'When to choose RTK Query: server cache, dedupe, polling, invalidation tags — I would use it for the REST layer here.',
        ]}
      />
    </div>
  );
}
