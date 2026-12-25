import { Profiler, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ProfilerOnRenderCallback } from 'react';
import { MockSocket } from '../../realtime/MockSocket';
import { useWebSocket, type ConnectionStatus } from '../../hooks/useWebSocket';
import type { ServerMessage, TagEvent } from '../../types';
import { Badge, Card, PageHeader, TalkingPoints, type BadgeTone } from '../../components/ui/Primitives';
import { Button } from '../../components/ui/Button';
import { mergeTags, type TagMap } from './mergeTags';
import { TagMarker, TagMarkerPlain, renderStats } from './TagMarker';

const W = 800;
const H = 500;
const ZONES = [
  { id: 'dock', label: 'Loading Dock', x: 15, y: 15, w: 240, h: 160 },
  { id: 'aisle-a', label: 'Aisle A', x: 280, y: 15, w: 240, h: 220 },
  { id: 'aisle-b', label: 'Aisle B', x: 545, y: 15, w: 240, h: 220 },
  { id: 'store', label: 'Storage', x: 15, y: 200, w: 240, h: 285 },
  { id: 'pack', label: 'Packing', x: 280, y: 260, w: 505, h: 225 },
];

const STATUS_TONE: Record<ConnectionStatus, BadgeTone> = {
  idle: 'neutral',
  connecting: 'info',
  open: 'ok',
  reconnecting: 'warn',
  failed: 'danger',
};

type Mode = 'live' | 'recording' | 'playback';

export default function LiveMapPage() {
  const [enabled, setEnabled] = useState(true);
  const [memoOn, setMemoOn] = useState(true);
  const [flaky, setFlaky] = useState(false);
  const [minRssi, setMinRssi] = useState(-95);
  const [selectedEpc, setSelectedEpc] = useState<string | null>(null);
  const [tags, setTags] = useState<TagMap>({});
  const [mode, setMode] = useState<Mode>('live');
  const [frameCount, setFrameCount] = useState(0);
  const [playIndex, setPlayIndex] = useState(0);
  const [stats, setStats] = useState({ markerRendersPerSec: 0, commitsPerSec: 0, avgCommitMs: 0, eventsPerSec: 0 });

  const modeRef = useRef(mode);
  useLayoutEffect(() => {
    modeRef.current = mode;
  });

  // --- High-frequency batching: buffer socket messages, flush once per animation frame.
  const bufferRef = useRef<TagEvent[]>([]);
  const rafRef = useRef<number | null>(null);
  const recordingRef = useRef<TagEvent[][]>([]);
  const profRef = useRef({ commits: 0, totalMs: 0, events: 0 });

  const flush = useCallback(() => {
    rafRef.current = null;
    const batch = bufferRef.current;
    bufferRef.current = [];
    if (batch.length === 0) return;
    if (modeRef.current === 'recording') {
      recordingRef.current.push(batch);
      setFrameCount(recordingRef.current.length);
    }
    setTags((prev) => mergeTags(prev, batch));
  }, []);

  const onMessage = useCallback(
    (msg: ServerMessage) => {
      if (msg.type !== 'tags' || modeRef.current === 'playback') return;
      profRef.current.events += msg.payload.length;
      bufferRef.current.push(...msg.payload);
      rafRef.current ??= requestAnimationFrame(flush);
    },
    [flush],
  );

  useEffect(
    () => () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    },
    [],
  );

  const socketFactory = useCallback(
    (url: string) => new MockSocket(url, { tagCount: 150, intervalMs: 80, dropChance: flaky ? 0.02 : 0, width: W, height: H }),
    [flaky],
  );

  const { status, retries, latencyMs } = useWebSocket<ServerMessage>('wss://smartlens.local/stream/tags', {
    enabled,
    onMessage,
    socketFactory,
    heartbeatMs: 2000,
  });

  // --- Playback of a recorded session
  useEffect(() => {
    if (mode !== 'playback') return;
    const frames = recordingRef.current;
    let i = 0;
    setTags({});
    const id = setInterval(() => {
      if (i >= frames.length) {
        clearInterval(id);
        setMode('live');
        return;
      }
      const frame = frames[i++];
      setTags((prev) => mergeTags(prev, frame));
      setPlayIndex(i);
    }, 16);
    return () => clearInterval(id);
  }, [mode]);

  // --- Stats sampling once per second
  useEffect(() => {
    const id = setInterval(() => {
      const p = profRef.current;
      setStats({
        markerRendersPerSec: renderStats.markerRenders,
        commitsPerSec: p.commits,
        avgCommitMs: p.commits ? +(p.totalMs / p.commits).toFixed(2) : 0,
        eventsPerSec: p.events,
      });
      renderStats.markerRenders = 0;
      profRef.current = { commits: 0, totalMs: 0, events: 0 };
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const onRender: ProfilerOnRenderCallback = useCallback((_id, _phase, actualDuration) => {
    profRef.current.commits += 1;
    profRef.current.totalMs += actualDuration;
  }, []);

  // Derived data: memoised so it only recomputes when tags/filter change.
  const visibleTags = useMemo(() => Object.values(tags).filter((t) => t.rssi >= minRssi), [tags, minRssi]);
  const onSelect = useCallback((epc: string) => setSelectedEpc((s) => (s === epc ? null : epc)), []);
  const selected = selectedEpc ? tags[selectedEpc] : undefined;

  const startRecording = () => {
    recordingRef.current = [Object.values(tags)]; // snapshot as first frame
    setFrameCount(1);
    setMode('recording');
  };

  const Marker = memoOn ? TagMarker : TagMarkerPlain;

  return (
    <div className="page">
      <PageHeader
        title="📡 Live RFID Floor Map (SmartLens)"
        subtitle="150 tags streamed over a (mock) WebSocket at ~12 msgs/sec, rendered on an SVG floor plan."
        resumeLine="React 19 + TypeScript interactive floor-map UI · React.memo/useMemo/useCallback + Profiler · Kafka → WebSocket with custom hooks for keep-alive & auto-reconnect."
      />

      <div className="grid-2">
        <Card
          title="Floor map"
          actions={
            <>
              <Badge tone={STATUS_TONE[status]}>
                {status}
                {retries > 0 ? ` (retry ${retries})` : ''}
              </Badge>
              {latencyMs != null && <Badge tone="info">ping {latencyMs}ms</Badge>}
              <Badge tone={mode === 'recording' ? 'danger' : mode === 'playback' ? 'info' : 'neutral'}>{mode}</Badge>
            </>
          }
        >
          <Profiler id="floor-map" onRender={onRender}>
            <svg viewBox={`0 0 ${W} ${H}`} className="floor-map" role="img" aria-label="Warehouse floor map with live RFID tags">
              {ZONES.map((z) => (
                <g key={z.id}>
                  <rect x={z.x} y={z.y} width={z.w} height={z.h} rx={8} className="zone" />
                  <text x={z.x + 10} y={z.y + 22} className="zone-label">
                    {z.label}
                  </text>
                </g>
              ))}
              {visibleTags.map((t) => (
                <Marker key={t.epc} tag={t} selected={t.epc === selectedEpc} onSelect={onSelect} />
              ))}
            </svg>
          </Profiler>
        </Card>

        <div className="stack">
          <Card title="Controls">
            <div className="controls">
              <label className="switch">
                <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} /> Connected
              </label>
              <label className="switch">
                <input type="checkbox" checked={memoOn} onChange={(e) => setMemoOn(e.target.checked)} /> Use React.memo
              </label>
              <label className="switch">
                <input type="checkbox" checked={flaky} onChange={(e) => setFlaky(e.target.checked)} /> Flaky network (drops)
              </label>
              <label>
                Min RSSI: {minRssi} dBm
                <input type="range" min={-95} max={-40} value={minRssi} onChange={(e) => setMinRssi(+e.target.value)} />
              </label>
              <div className="row">
                {mode !== 'recording' ? (
                  <Button variant="danger" onClick={startRecording} disabled={mode === 'playback' || status !== 'open'}>
                    ● Record
                  </Button>
                ) : (
                  <Button variant="secondary" onClick={() => setMode('live')}>
                    ■ Stop ({frameCount} frames)
                  </Button>
                )}
                <Button
                  variant="secondary"
                  onClick={() => setMode('playback')}
                  disabled={mode !== 'live' || recordingRef.current.length < 2}
                >
                  ▶ Playback
                </Button>
              </div>
              {mode === 'playback' && (
                <progress max={recordingRef.current.length} value={playIndex} aria-label="Playback progress" />
              )}
            </div>
          </Card>

          <Card title="React Profiler (per second)">
            <dl className="stats">
              <dt>Tag events received</dt>
              <dd>{stats.eventsPerSec}</dd>
              <dt>React commits</dt>
              <dd>{stats.commitsPerSec}</dd>
              <dt>Marker renders</dt>
              <dd className={memoOn ? 'ok' : 'danger'}>{stats.markerRendersPerSec}</dd>
              <dt>Avg commit time</dt>
              <dd>{stats.avgCommitMs} ms</dd>
              <dt>Visible tags</dt>
              <dd>{visibleTags.length}</dd>
            </dl>
            <p className="muted small">Toggle “Use React.memo” and watch marker renders jump ~6-7×.</p>
          </Card>

          <Card title="Selected tag">
            {selected ? (
              <dl className="stats">
                <dt>EPC</dt>
                <dd className="mono">{selected.epc}</dd>
                <dt>Position</dt>
                <dd>
                  {selected.x.toFixed(0)}, {selected.y.toFixed(0)}
                </dd>
                <dt>RSSI</dt>
                <dd>{selected.rssi} dBm</dd>
              </dl>
            ) : (
              <p className="muted">Click a tag on the map.</p>
            )}
          </Card>
        </div>
      </div>

      <TalkingPoints
        points={[
          'Batching: socket messages are buffered in a ref and flushed once per requestAnimationFrame → at most 60 state updates/sec no matter how chatty the stream is.',
          'Structural sharing: mergeTags() keeps object identity for unchanged tags, so React.memo on <TagMarker> can skip ~85% of markers per frame.',
          'onSelect is wrapped in useCallback; without it every marker re-renders even with memo (new function prop each render).',
          'useWebSocket keeps onMessage in a "latest ref" so changing the handler never tears down the socket; reconnect uses exponential backoff + jitter, heartbeat detects half-open connections.',
          'Cleanup on unmount: clear intervals/timeouts, cancel rAF, null socket handlers, close with code 1000 → no memory leaks or setState on unmounted components.',
          'For 10k+ markers: move to Canvas (Konva.js / layering), offload parsing (Avro/Protobuf decode) to a Web Worker, and virtualise lists.',
          'React Profiler API (onRender) measured commit times; DevTools Profiler flamegraph + "why did this render" to find culprits.',
        ]}
      />
    </div>
  );
}
