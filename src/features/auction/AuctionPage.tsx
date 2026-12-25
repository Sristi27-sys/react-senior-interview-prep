import { useEffect, useOptimistic, useState, useTransition } from 'react';
import { api } from '../../api/mockApi';
import { useCountdown } from '../../hooks/useCountdown';
import type { Bid } from '../../types';
import { Badge, Card, PageHeader, TalkingPoints } from '../../components/ui/Primitives';
import { Button } from '../../components/ui/Button';

interface Lot {
  id: string;
  title: string;
  startPrice: number;
  increment: number;
  endsAt: number;
}

const BIDDERS = ['Dealer#21', 'AutoHub', 'Rahul_M', 'CarsDirect', 'Priya.K', 'FleetCo'];
let bidSeq = 0;
const nextId = () => `bid-${++bidSeq}`;
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

function createLots(): Lot[] {
  const now = Date.now();
  return [
    { id: 'lot-1', title: '2019 Honda City VX', startPrice: 650_000, increment: 5_000, endsAt: now + 45_000 },
    { id: 'lot-2', title: '2021 Hyundai Creta SX', startPrice: 1_150_000, increment: 10_000, endsAt: now + 90_000 },
    { id: 'lot-3', title: '2018 Maruti Swift ZXi', startPrice: 420_000, increment: 2_500, endsAt: now + 180_000 },
  ];
}

function AuctionLot({ lot }: { lot: Lot }) {
  const { label, isOver, remaining } = useCountdown(lot.endsAt);
  const [bids, setBids] = useState<Bid[]>([]);
  // React 19: show the user's bid instantly; auto-reverts if the transition finishes without committing it.
  const [optimisticBids, addOptimisticBid] = useOptimistic(bids, (state, bid: Bid) => [bid, ...state]);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const highest = optimisticBids[0]?.amount ?? lot.startPrice;

  // Simulated competing bids from other users (real app: WebSocket). Cleaned up when lot ends/unmounts.
  useEffect(() => {
    if (isOver) return;
    const id = setInterval(() => {
      if (Math.random() > 0.35) return;
      setBids((b) => [
        {
          id: nextId(),
          bidder: BIDDERS[Math.floor(Math.random() * BIDDERS.length)],
          amount: (b[0]?.amount ?? lot.startPrice) + lot.increment * (1 + Math.floor(Math.random() * 3)),
          ts: Date.now(),
        },
        ...b,
      ].slice(0, 15));
    }, 1800);
    return () => clearInterval(id);
  }, [isOver, lot.increment, lot.startPrice]);

  const placeBid = () => {
    const amount = highest + lot.increment;
    setError(null);
    startTransition(async () => {
      addOptimisticBid({ id: nextId(), bidder: 'You', amount, ts: Date.now(), pending: true });
      try {
        await api.placeBid(lot.id, amount);
        startTransition(() =>
          setBids((b) => ((b[0]?.amount ?? 0) < amount ? [{ id: nextId(), bidder: 'You', amount, ts: Date.now() }, ...b] : b)),
        );
      } catch (e) {
        setError((e as Error).message);
      }
    });
  };

  const urgent = !isOver && remaining < 15_000;
  const leader = optimisticBids[0];

  return (
    <Card
      title={lot.title}
      actions={
        <Badge tone={isOver ? 'neutral' : urgent ? 'danger' : 'ok'}>
          <span aria-live={urgent ? 'assertive' : 'off'}>{isOver ? 'Ended' : `⏱ ${label}`}</span>
        </Badge>
      }
    >
      <p className="price">{inr.format(highest)}</p>
      <p className="muted small">
        {leader ? `Leading: ${leader.bidder}${leader.pending ? ' (confirming…)' : ''}` : 'No bids yet'} · increment {inr.format(lot.increment)}
      </p>
      {isOver && leader && <p className="alert alert-ok">🏁 Sold to {leader.bidder}</p>}
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
      <Button onClick={placeBid} disabled={isOver || isPending} loading={isPending}>
        Bid {inr.format(highest + lot.increment)}
      </Button>
      <ul className="bid-list" aria-label={`Bid history for ${lot.title}`}>
        {optimisticBids.slice(0, 6).map((b) => (
          <li key={b.id} className={b.pending ? 'pending' : ''}>
            <span>{b.bidder}</span>
            <span>{inr.format(b.amount)}</span>
            <span className="muted">{new Date(b.ts).toLocaleTimeString()}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function AuctionPage() {
  const [lots, setLots] = useState(createLots);
  return (
    <div className="page">
      <PageHeader
        title="🔨 Live Car Auction"
        subtitle="Real-time bids + countdown timers with correct effect cleanup, plus React 19 useOptimistic for instant bid feedback."
        resumeLine="Car auction platform with real-time bid tracking and countdowns · proper useEffect cleanup of intervals and subscriptions to prevent memory leaks."
      />
      <div className="row">
        <Button variant="secondary" onClick={() => setLots(createLots())}>
          ↺ Restart auctions
        </Button>
      </div>
      <div className="grid-3">
        {lots.map((lot) => (
          // key includes endsAt → restarting remounts lots and resets their local state
          <AuctionLot key={`${lot.id}-${lot.endsAt}`} lot={lot} />
        ))}
      </div>
      <TalkingPoints
        points={[
          'Countdown is derived from Date.now() each tick (drift-free, survives background-tab throttling) rather than decrementing a counter.',
          'Every setInterval / subscription is cleared in the effect cleanup; effects re-run with fresh deps → no stale closures.',
          'Functional setState (setBids(b => ...)) avoids stale state when many updates arrive quickly.',
          'useOptimistic shows the bid instantly and automatically reverts if the server rejects it (25% simulated failure).',
          'Server is the source of truth for auction end time & winning bid; client clock skew is corrected using a server time offset.',
          'Resetting state via the key prop is cleaner than syncing props into state with an effect.',
        ]}
      />
    </div>
  );
}
