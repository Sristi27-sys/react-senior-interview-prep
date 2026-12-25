import type { TagEvent } from '../types';

export interface MockSocketOptions {
  tagCount?: number;
  intervalMs?: number;
  /** Probability per tick that the "server" drops the connection (tests reconnect). */
  dropChance?: number;
  width?: number;
  height?: number;
}

/**
 * A browser-only stand-in for a WebSocket server that streams RFID tag
 * locations (in production: Kafka (Avro/Protobuf) -> gateway -> WebSocket).
 * Implements the subset of the WebSocket API that useWebSocket relies on.
 */
export class MockSocket {
  readyState = 0; // CONNECTING
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: ((e: { code: number; reason: string }) => void) | null = null;
  onerror: ((e?: unknown) => void) | null = null;

  private timer?: ReturnType<typeof setInterval>;
  private tags: TagEvent[];
  private opts: Required<MockSocketOptions>;

  constructor(public url: string, opts: MockSocketOptions = {}) {
    this.opts = { tagCount: 120, intervalMs: 100, dropChance: 0, width: 800, height: 500, ...opts };
    this.tags = Array.from({ length: this.opts.tagCount }, (_, i) => ({
      epc: `E280-1160-6000-${String(i).padStart(4, '0')}`,
      x: 30 + Math.random() * (this.opts.width - 60),
      y: 30 + Math.random() * (this.opts.height - 60),
      rssi: -40 - Math.round(Math.random() * 55),
      ts: Date.now(),
    }));
    setTimeout(() => {
      if (this.readyState !== 0) return;
      this.readyState = 1; // OPEN
      this.onopen?.();
      // Send a full snapshot first, then deltas.
      this.emit(this.tags);
      this.start();
    }, 300);
  }

  private emit(batch: TagEvent[]) {
    this.onmessage?.({ data: JSON.stringify({ type: 'tags', payload: batch }) });
  }

  private start() {
    const { intervalMs, dropChance, width, height } = this.opts;
    this.timer = setInterval(() => {
      if (Math.random() < dropChance) {
        this.finish(1006, 'Abnormal closure (simulated network drop)');
        return;
      }
      // Only ~15% of tags move each tick -> great for showing React.memo wins.
      const moved: TagEvent[] = [];
      this.tags = this.tags.map((t) => {
        if (Math.random() > 0.15) return t;
        const n: TagEvent = {
          ...t,
          x: clamp(t.x + (Math.random() - 0.5) * 30, 20, width - 20),
          y: clamp(t.y + (Math.random() - 0.5) * 30, 20, height - 20),
          rssi: clamp(t.rssi + Math.round((Math.random() - 0.5) * 6), -95, -35),
          ts: Date.now(),
        };
        moved.push(n);
        return n;
      });
      if (moved.length) this.emit(moved);
    }, intervalMs);
  }

  send(data: string) {
    if (this.readyState !== 1) throw new Error('InvalidStateError: socket is not open');
    const msg = JSON.parse(data) as { type: string };
    if (msg.type === 'ping') {
      setTimeout(() => this.onmessage?.({ data: JSON.stringify({ type: 'pong', ts: Date.now() }) }), 15);
    }
  }

  close(code = 1000, reason = 'Normal closure') {
    this.finish(code, reason);
  }

  private finish(code: number, reason: string) {
    if (this.readyState === 3) return;
    clearInterval(this.timer);
    this.readyState = 3; // CLOSED
    this.onclose?.({ code, reason });
  }
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
