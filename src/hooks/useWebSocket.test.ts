import { act, renderHook } from '@testing-library/react';
import { useWebSocket, type SocketLike } from './useWebSocket';

type Msg = { type: string; value?: number };

class FakeSocket implements SocketLike {
  static instances: FakeSocket[] = [];
  readyState = 0;
  sent: string[] = [];
  closedWith: number | null = null;
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: ((e: { code: number; reason: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public url: string) {
    FakeSocket.instances.push(this);
  }
  send(data: string) {
    this.sent.push(data);
  }
  close(code = 1000) {
    this.closedWith = code;
    this.readyState = 3;
    this.onclose?.({ code, reason: '' });
  }
  // test helpers
  serverOpen() {
    this.readyState = 1;
    this.onopen?.();
  }
  serverMessage(msg: unknown) {
    this.onmessage?.({ data: JSON.stringify(msg) });
  }
  serverDrop() {
    this.readyState = 3;
    this.onclose?.({ code: 1006, reason: 'drop' });
  }
}

const factory = (url: string) => new FakeSocket(url);

describe('useWebSocket', () => {
  beforeEach(() => {
    FakeSocket.instances = [];
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it('connects, delivers messages and ignores pongs', () => {
    const onMessage = vi.fn();
    const { result } = renderHook(() => useWebSocket<Msg>('ws://x', { onMessage, socketFactory: factory }));
    expect(result.current.status).toBe('connecting');

    act(() => FakeSocket.instances[0].serverOpen());
    expect(result.current.status).toBe('open');

    act(() => FakeSocket.instances[0].serverMessage({ type: 'tags', value: 1 }));
    act(() => FakeSocket.instances[0].serverMessage({ type: 'pong' }));
    expect(onMessage).toHaveBeenCalledTimes(1);
    expect(onMessage).toHaveBeenCalledWith({ type: 'tags', value: 1 });
  });

  it('sends heartbeat pings while open', () => {
    renderHook(() => useWebSocket<Msg>('ws://x', { onMessage: vi.fn(), socketFactory: factory, heartbeatMs: 1000 }));
    act(() => FakeSocket.instances[0].serverOpen());
    act(() => vi.advanceTimersByTime(3000));
    expect(FakeSocket.instances[0].sent.filter((s) => s.includes('ping'))).toHaveLength(3);
  });

  it('reconnects with backoff after an abnormal close', () => {
    const { result } = renderHook(() =>
      useWebSocket<Msg>('ws://x', { onMessage: vi.fn(), socketFactory: factory, baseDelayMs: 500 }),
    );
    act(() => FakeSocket.instances[0].serverOpen());
    act(() => FakeSocket.instances[0].serverDrop());
    expect(result.current.status).toBe('reconnecting');
    expect(result.current.retries).toBe(1);
    expect(FakeSocket.instances).toHaveLength(1);

    act(() => vi.advanceTimersByTime(800)); // 500ms base + up to 200ms jitter
    expect(FakeSocket.instances).toHaveLength(2);

    act(() => FakeSocket.instances[1].serverOpen());
    expect(result.current.status).toBe('open');
    expect(result.current.retries).toBe(0);
  });

  it('gives up after maxRetries', () => {
    const { result } = renderHook(() =>
      useWebSocket<Msg>('ws://x', { onMessage: vi.fn(), socketFactory: factory, baseDelayMs: 10, maxRetries: 2 }),
    );
    act(() => FakeSocket.instances[0].serverDrop());
    act(() => vi.advanceTimersByTime(500));
    act(() => FakeSocket.instances[1].serverDrop());
    act(() => vi.advanceTimersByTime(500));
    act(() => FakeSocket.instances[2].serverDrop());
    expect(result.current.status).toBe('failed');
  });

  it('closes cleanly on unmount and does not reconnect', () => {
    const { unmount } = renderHook(() => useWebSocket<Msg>('ws://x', { onMessage: vi.fn(), socketFactory: factory }));
    act(() => FakeSocket.instances[0].serverOpen());
    unmount();
    expect(FakeSocket.instances[0].closedWith).toBe(1000);
    act(() => vi.advanceTimersByTime(60_000));
    expect(FakeSocket.instances).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});
