import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface SocketLike {
  readyState: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
  onopen: (() => void) | null;
  onmessage: ((e: { data: string }) => void) | null;
  onclose: ((e: { code: number; reason: string }) => void) | null;
  onerror: ((e?: unknown) => void) | null;
}

export type ConnectionStatus = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'failed';

export interface UseWebSocketOptions<T> {
  onMessage: (msg: T) => void;
  enabled?: boolean;
  heartbeatMs?: number;
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  socketFactory?: (url: string) => SocketLike;
}

const defaultFactory = (url: string) => new WebSocket(url) as unknown as SocketLike;

/**
 * Resilient WebSocket hook.
 *  - keep-alive heartbeat (ping/pong) + latency measurement
 *  - auto-reconnect with exponential backoff + jitter
 *  - "latest ref" pattern so the consumer's onMessage never re-creates the socket
 *  - full cleanup on unmount / url change (no leaked timers or sockets)
 */
export function useWebSocket<T extends { type: string }>(url: string, options: UseWebSocketOptions<T>) {
  const {
    enabled = true,
    heartbeatMs = 5000,
    maxRetries = 8,
    baseDelayMs = 500,
    maxDelayMs = 10_000,
  } = options;

  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [retries, setRetries] = useState(0);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);

  const onMessageRef = useRef(options.onMessage);
  const factoryRef = useRef(options.socketFactory ?? defaultFactory);
  useLayoutEffect(() => {
    onMessageRef.current = options.onMessage;
    factoryRef.current = options.socketFactory ?? defaultFactory;
  });

  const socketRef = useRef<SocketLike | null>(null);

  const send = useCallback((data: unknown) => {
    const ws = socketRef.current;
    if (ws && ws.readyState === 1) ws.send(JSON.stringify(data));
  }, []);

  useEffect(() => {
    if (!enabled) {
      setStatus('idle');
      return;
    }
    let disposed = false;
    let attempt = 0;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let heartbeatTimer: ReturnType<typeof setInterval> | undefined;
    let pingSentAt = 0;

    const connect = () => {
      setStatus(attempt === 0 ? 'connecting' : 'reconnecting');
      const ws = factoryRef.current(url);
      socketRef.current = ws;

      ws.onopen = () => {
        attempt = 0;
        setRetries(0);
        setStatus('open');
        heartbeatTimer = setInterval(() => {
          if (ws.readyState !== 1) return;
          pingSentAt = Date.now();
          ws.send(JSON.stringify({ type: 'ping' }));
        }, heartbeatMs);
      };

      ws.onmessage = (event) => {
        let msg: T;
        try {
          msg = JSON.parse(event.data) as T;
        } catch {
          return; // ignore malformed frames
        }
        if (msg.type === 'pong') {
          setLatencyMs(Date.now() - pingSentAt);
          return;
        }
        onMessageRef.current(msg);
      };

      ws.onerror = () => {
        /* onclose always follows onerror; reconnect logic lives there */
      };

      ws.onclose = (event) => {
        clearInterval(heartbeatTimer);
        if (disposed || event.code === 1000) return;
        if (attempt >= maxRetries) {
          setStatus('failed');
          return;
        }
        const delay = Math.min(baseDelayMs * 2 ** attempt, maxDelayMs) + Math.random() * 200;
        attempt += 1;
        setRetries(attempt);
        setStatus('reconnecting');
        reconnectTimer = setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      disposed = true;
      clearTimeout(reconnectTimer);
      clearInterval(heartbeatTimer);
      const ws = socketRef.current;
      if (ws) {
        ws.onmessage = null;
        ws.onclose = null;
        ws.close(1000, 'Component unmounted');
      }
      socketRef.current = null;
    };
  }, [url, enabled, heartbeatMs, maxRetries, baseDelayMs, maxDelayMs]);

  return { status, retries, latencyMs, send };
}
