import reducer, {
  deviceStatusChanged,
  fetchDevices,
  initialDevicesState,
  rebootDevice,
  selectFilteredDevices,
  selectStatusCounts,
  statusFilterChanged,
} from './devicesSlice';
import type { RootState } from './index';
import type { Device } from '../types';

const devices: Device[] = [
  { id: 'FX-1', name: 'Reader 1', site: 'A', ip: '10.0.0.1', status: 'online', firmware: '1', lastSeen: 0 },
  { id: 'FX-2', name: 'Reader 2', site: 'B', ip: '10.0.0.2', status: 'offline', firmware: '1', lastSeen: 0 },
  { id: 'FX-3', name: 'Reader 3', site: 'A', ip: '10.0.0.3', status: 'online', firmware: '1', lastSeen: 0 },
];

const loaded = () => reducer(initialDevicesState, fetchDevices.fulfilled(devices, 'req', undefined));
const root = (devicesState: ReturnType<typeof reducer>) => ({ devices: devicesState }) as RootState;

describe('devicesSlice', () => {
  it('normalises fetched devices', () => {
    const state = loaded();
    expect(state.ids).toEqual(['FX-1', 'FX-2', 'FX-3']);
    expect(state.loading).toBe('succeeded');
  });

  it('ignores aborted fetches but records real failures', () => {
    const aborted = fetchDevices.rejected(null, 'req', undefined);
    (aborted.meta as { aborted: boolean }).aborted = true;
    expect(reducer(initialDevicesState, aborted).loading).toBe('idle');

    const failed = reducer(initialDevicesState, fetchDevices.rejected(new Error('boom'), 'req', undefined));
    expect(failed.loading).toBe('failed');
    expect(failed.error).toBe('boom');
  });

  it('applies live status updates', () => {
    const state = reducer(loaded(), deviceStatusChanged({ id: 'FX-2', status: 'online', lastSeen: 99 }));
    expect(state.entities['FX-2'].status).toBe('online');
    expect(state.entities['FX-2'].lastSeen).toBe(99);
  });

  it('performs optimistic reboot with rollback on failure', () => {
    let state = reducer(loaded(), rebootDevice.pending('r1', 'FX-2'));
    expect(state.entities['FX-2'].status).toBe('rebooting');
    state = reducer(state, rebootDevice.rejected(new Error('nope'), 'r1', 'FX-2'));
    expect(state.entities['FX-2'].status).toBe('offline');
    expect(state.rollback).toEqual({});
  });

  it('memoised selectors filter and count', () => {
    const state = reducer(loaded(), statusFilterChanged('online'));
    const s = root(state);
    const first = selectFilteredDevices(s);
    expect(first.map((d) => d.id)).toEqual(['FX-1', 'FX-3']);
    // same input → same reference (no needless re-renders)
    expect(selectFilteredDevices(s)).toBe(first);
    expect(selectStatusCounts(s)).toEqual({ online: 2, offline: 1, degraded: 0, rebooting: 0 });
  });
});
