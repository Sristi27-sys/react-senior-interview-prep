import type { TagEvent } from '../../types';

export type TagMap = Record<string, TagEvent>;

/**
 * Merge a batch of tag events into state while PRESERVING object identity for
 * tags that didn't change. Returns `prev` itself if nothing changed so React
 * can bail out of the re-render entirely.
 */
export function mergeTags(prev: TagMap, batch: TagEvent[]): TagMap {
  let next: TagMap | null = null;
  for (const e of batch) {
    const old = (next ?? prev)[e.epc];
    if (old && old.x === e.x && old.y === e.y && old.rssi === e.rssi) continue;
    next ??= { ...prev };
    next[e.epc] = e;
  }
  return next ?? prev;
}
