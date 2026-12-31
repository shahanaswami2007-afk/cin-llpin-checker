import { useRef, useState } from 'react';
import { TriangleAlert, X } from 'lucide-react';
import { getSegments } from '../lib/segments.js';

// Colour means status only: sound parts are plain ink.
const LOOK = {
  ok: { line: 'border-ink/30', text: 'text-ink', word: 'no problem found' },
  warning: { line: 'border-review', text: 'text-review', word: 'needs review', problem: 'needs review' },
  error: { line: 'border-bad', text: 'text-bad', word: 'invalid', problem: 'is invalid' },
};

const positions = ({ start, end }) => {
  if (!start) return null;
  return start === end ? `Character ${start}` : `Characters ${start} to ${end}`;
};

// Give this component a `key` per row so the selected part resets.
export default function CinVisualiser({ row }) {
  const segments = getSegments(row);
  const firstProblem = segments?.findIndex((s) => s.state !== 'ok') ?? -1;
  const [active, setActive] = useState(Math.max(firstProblem, 0));
  const buttons = useRef([]);

  if (!segments) return null;
  const part = segments[active];

  function handleKey(event) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = Math.min(Math.max(active + step, 0), segments.length - 1);
    setActive(next);
    buttons.current[next].focus();
  }

  return (
    <div>
      <div
        role="group"
        aria-label={`Parts of the ${row.type}. Use left and right arrow keys.`}
        onKeyDown={handleKey}
        className="flex items-stretch gap-1 sm:gap-2"
      >
        {segments.map((segment, i) => (
          <button
            key={segment.key}
            ref={(el) => (buttons.current[i] = el)}
            type="button"
            tabIndex={i === active ? 0 : -1}
            aria-pressed={i === active}
            aria-label={`${segment.label}: ${segment.value}, ${LOOK[segment.state].word}`}
            onClick={() => setActive(i)}
            style={{ flexGrow: segment.value.length, flexBasis: 'auto' }}
            className={`flex min-h-14 min-w-7 cursor-pointer flex-col items-center justify-center border-b-4 px-0.5 font-mono text-sm break-all focus-visible:outline-2 focus-visible:outline-accent sm:text-xl ${LOOK[segment.state].line} ${LOOK[segment.state].text} ${i === active ? 'bg-ink/10 font-semibold' : 'hover:bg-ink/5'}`}
          >
            {segment.value}
            {/* Shape as well as colour marks a problem. */}
            <span aria-hidden="true" className="flex h-3.5 items-center">
              {segment.state === 'warning' && <TriangleAlert className="h-3.5 w-3.5" />}
              {segment.state === 'error' && <X className="h-3.5 w-3.5" />}
            </span>
          </button>
        ))}
      </div>

      <div aria-live="polite" data-testid="segment-explanation" className="mt-3 border-t border-ink/15 pt-3 text-sm">
        <p className="flex flex-wrap items-baseline justify-between gap-2">
          <strong className="text-base">{part.label}</strong>
          <span className="text-slate-600">{positions(part)}</span>
        </p>
        <p className="mt-1">
          <span className="font-mono font-semibold break-all">{part.value}</span>
          {part.decoded && part.decoded !== part.value && ` means ${part.decoded}`}
        </p>
        <p className="mt-1 text-slate-600">{part.meaning}</p>
        {/* The full message is listed with the row, so it is not repeated here. */}
        {part.state !== 'ok' && (
          <p className={`mt-2 font-medium ${LOOK[part.state].text}`}>
            This part {LOOK[part.state].problem}. Expected here: {part.expected}
          </p>
        )}
      </div>
    </div>
  );
}
