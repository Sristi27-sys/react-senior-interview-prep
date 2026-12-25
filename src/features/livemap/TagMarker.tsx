import { memo } from 'react';
import type { TagEvent } from '../../types';

/** Mutable counter read by the stats panel (demo instrumentation only). */
export const renderStats = { markerRenders: 0 };

interface TagMarkerProps {
  tag: TagEvent;
  selected: boolean;
  onSelect: (epc: string) => void;
}

function TagMarkerImpl({ tag, selected, onSelect }: TagMarkerProps) {
  renderStats.markerRenders++;
  const color = tag.rssi > -60 ? 'var(--ok)' : tag.rssi > -75 ? 'var(--warn)' : 'var(--danger)';
  return (
    <g
      className="tag-marker"
      style={{ transform: `translate(${tag.x}px, ${tag.y}px)` }}
      onClick={() => onSelect(tag.epc)}
      aria-label={`Tag ${tag.epc}, RSSI ${tag.rssi}`}
    >
      <circle r={selected ? 9 : 5} fill={color} stroke={selected ? 'var(--text)' : 'none'} strokeWidth={2} />
      {selected && (
        <text y={-14} textAnchor="middle" className="tag-label">
          …{tag.epc.slice(-4)}
        </text>
      )}
    </g>
  );
}

/**
 * Memoised marker: only re-renders when *its* tag object, selection or
 * onSelect reference changes. Works because mergeTags() preserves object
 * identity for unchanged tags and onSelect is wrapped in useCallback.
 */
export const TagMarker = memo(TagMarkerImpl);
export const TagMarkerPlain = TagMarkerImpl;
