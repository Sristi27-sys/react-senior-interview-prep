import type { Device, DeviceStatus, Holding } from '../types';

/**
 * Fake REST layer. Mimics latency, AbortSignal support and random failures so
 * that loading / error / retry states can be demonstrated in the UI.
 */
export const apiConfig = {
  latency: 500,
  failRate: 0,
};

export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Aborted', 'AbortError'));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(t);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

async function simulate(signal?: AbortSignal, failRate = apiConfig.failRate) {
  await sleep(apiConfig.latency, signal);
  if (Math.random() < failRate) throw new Error('503 Service Unavailable (simulated)');
}

const SITES = ['Bangalore DC', 'Mumbai Warehouse', 'Noida Hub', 'Pune Store'];

let devices: Device[] = Array.from({ length: 28 }, (_, i) => ({
  id: `FX-${1000 + i}`,
  name: `FX9600 Reader ${i + 1}`,
  site: SITES[i % SITES.length],
  ip: `10.0.${Math.floor(i / 8)}.${10 + i}`,
  status: (i % 7 === 0 ? 'offline' : i % 5 === 0 ? 'degraded' : 'online') as DeviceStatus,
  firmware: i % 3 === 0 ? '3.21.4' : '3.22.1',
  lastSeen: Date.now(),
}));

/** Deterministic PRNG so generated data is stable between reloads. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SECTORS = ['Banking', 'IT', 'Pharma', 'Auto', 'FMCG', 'Energy', 'Metals', 'Telecom'];
const PREFIX = ['ALP', 'BHR', 'CRX', 'DLT', 'EVR', 'FIN', 'GLX', 'HDR', 'INF', 'JUP', 'KRT', 'LUX'];

function generateHoldings(count: number): Holding[] {
  const rand = mulberry32(42);
  return Array.from({ length: count }, (_, i) => {
    const avg = Math.round((50 + rand() * 4950) * 100) / 100;
    const change = (rand() - 0.45) * 0.6;
    return {
      id: i + 1,
      symbol: `${PREFIX[i % PREFIX.length]}${i}`,
      name: `${PREFIX[i % PREFIX.length]} Industries ${i}`,
      sector: SECTORS[Math.floor(rand() * SECTORS.length)],
      qty: 1 + Math.floor(rand() * 500),
      avgPrice: avg,
      ltp: Math.round(avg * (1 + change) * 100) / 100,
    };
  });
}

let holdingsCache: Holding[] | null = null;

export const api = {
  async getDevices(signal?: AbortSignal): Promise<Device[]> {
    await simulate(signal);
    return structuredClone(devices);
  },

  async rebootDevice(id: string): Promise<Device> {
    await sleep(1500);
    if (Math.random() < 0.2) throw new Error(`Reboot of ${id} failed (simulated)`);
    devices = devices.map((d) => (d.id === id ? { ...d, status: 'online', lastSeen: Date.now() } : d));
    return structuredClone(devices.find((d) => d.id === id)!);
  },

  async getHoldings(signal?: AbortSignal): Promise<Holding[]> {
    await simulate(signal);
    holdingsCache ??= generateHoldings(5000);
    return holdingsCache;
  },

  async placeBid(_lotId: string, amount: number): Promise<{ accepted: true; amount: number }> {
    await sleep(800);
    if (Math.random() < 0.25) throw new Error('Bid rejected: you were outbid or network failed');
    return { accepted: true, amount };
  },

  async submitOnboarding(data: unknown, forceFail = false): Promise<{ applicationId: string }> {
    await sleep(apiConfig.latency);
    if (forceFail) throw new Error('KYC service timeout (simulated). Please retry.');
    void data;
    return { applicationId: `APP-${Math.floor(Math.random() * 1e6)}` };
  },
};
