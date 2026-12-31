import { getSegments } from '../lib/segments.js';

const FILL = { ok: 'bg-ink/25 h-1.5', warning: 'bg-review h-3', error: 'bg-bad h-3' };

// A tiny picture showing which part of a number has a problem.
export default function SegmentMark({ row }) {
  const segments = getSegments(row);
  if (!segments) return null;
  return (
    <span aria-hidden="true" className="flex h-3 w-16 items-end gap-0.5">
      {segments.map((s) => (
        <span key={s.key} className={FILL[s.state]} style={{ flexGrow: s.value.length, flexBasis: 0 }} />
      ))}
    </span>
  );
}
