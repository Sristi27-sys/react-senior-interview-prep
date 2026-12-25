import { createAsyncThunk, createEntityAdapter, createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { api } from '../api/mockApi';
import type { Device, DeviceStatus } from '../types';
import type { RootState } from './index';

const devicesAdapter = createEntityAdapter<Device>({
  sortComparer: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }),
});

export interface DevicesFilter {
  search: string;
  status: DeviceStatus | 'all';
  site: string;
}

interface DevicesExtraState {
  loading: 'idle' | 'pending' | 'succeeded' | 'failed';
  error: string | null;
  filter: DevicesFilter;
  /** Previous status kept for optimistic-update rollback. */
  rollback: Record<string, DeviceStatus>;
}

export const initialDevicesState = devicesAdapter.getInitialState<DevicesExtraState>({
  loading: 'idle',
  error: null,
  filter: { search: '', status: 'all', site: 'all' },
  rollback: {},
});

export const fetchDevices = createAsyncThunk('devices/fetchAll', (_: void, { signal }) => api.getDevices(signal));

export const rebootDevice = createAsyncThunk('devices/reboot', (id: string) => api.rebootDevice(id));

const devicesSlice = createSlice({
  name: 'devices',
  initialState: initialDevicesState,
  reducers: {
    // Immer lets us write "mutating" code that produces immutable updates.
    deviceStatusChanged(state, action: PayloadAction<{ id: string; status: DeviceStatus; lastSeen: number }>) {
      const { id, status, lastSeen } = action.payload;
      const existing = state.entities[id];
      if (!existing || existing.status === 'rebooting') return;
      existing.status = status;
      existing.lastSeen = lastSeen;
    },
    searchChanged(state, action: PayloadAction<string>) {
      state.filter.search = action.payload;
    },
    statusFilterChanged(state, action: PayloadAction<DevicesFilter['status']>) {
      state.filter.status = action.payload;
    },
    siteFilterChanged(state, action: PayloadAction<string>) {
      state.filter.site = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDevices.pending, (state) => {
        state.loading = 'pending';
        state.error = null;
      })
      .addCase(fetchDevices.fulfilled, (state, action) => {
        state.loading = 'succeeded';
        devicesAdapter.setAll(state, action.payload);
      })
      .addCase(fetchDevices.rejected, (state, action) => {
        if (action.meta.aborted) return; // component unmounted - not an error
        state.loading = 'failed';
        state.error = action.error.message ?? 'Failed to load devices';
      })
      // Optimistic update with rollback
      .addCase(rebootDevice.pending, (state, action) => {
        const d = state.entities[action.meta.arg];
        if (!d) return;
        state.rollback[d.id] = d.status;
        d.status = 'rebooting';
      })
      .addCase(rebootDevice.fulfilled, (state, action) => {
        delete state.rollback[action.payload.id];
        devicesAdapter.upsertOne(state, action.payload);
      })
      .addCase(rebootDevice.rejected, (state, action) => {
        const id = action.meta.arg;
        const d = state.entities[id];
        if (d) d.status = state.rollback[id] ?? 'offline';
        delete state.rollback[id];
        state.error = action.error.message ?? 'Reboot failed';
      });
  },
});

export const { deviceStatusChanged, searchChanged, statusFilterChanged, siteFilterChanged } = devicesSlice.actions;
export default devicesSlice.reducer;

// ---------- Selectors (memoised with Reselect) ----------
export const { selectAll: selectAllDevices, selectById: selectDeviceById } = devicesAdapter.getSelectors<RootState>(
  (s) => s.devices,
);
const selectFilter = (s: RootState) => s.devices.filter;

export const selectFilteredDevices = createSelector([selectAllDevices, selectFilter], (devices, f) => {
  const q = f.search.trim().toLowerCase();
  return devices.filter(
    (d) =>
      (f.status === 'all' || d.status === f.status) &&
      (f.site === 'all' || d.site === f.site) &&
      (!q || d.name.toLowerCase().includes(q) || d.id.toLowerCase().includes(q) || d.ip.includes(q)),
  );
});

export const selectStatusCounts = createSelector([selectAllDevices], (devices) =>
  devices.reduce<Record<DeviceStatus, number>>(
    (acc, d) => {
      acc[d.status] += 1;
      return acc;
    },
    { online: 0, offline: 0, degraded: 0, rebooting: 0 },
  ),
);

export const selectSites = createSelector([selectAllDevices], (devices) => [...new Set(devices.map((d) => d.site))].sort());
