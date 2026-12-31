import { memo } from 'react';
import { ChevronLeft, ChevronRight, Copy } from 'lucide-react';
import { entityType } from '../lib/exportCsv.js';
import { getSegments, nextStep } from '../lib/segments.js';
import { STATUS } from '../lib/validateCin.js';
import CinVisualiser from './CinVisualiser.jsx';
import Message from './Message.jsx';
import StatusBadge from './StatusBadge.jsx';

const DETAILS = [
  ['listing', 'Listing'],
  ['state', 'State'],
  ['year', 'Year of incorporation'],
  ['companyType', 'Company type'],
  ['industryCode', 'Industry code'],
  ['registrationNumber', 'Registration number'],
];

const MESSAGE_GROUPS = [
  ['errors', 'Error', 'border-bad'],
  ['warnings', 'Warning', 'border-review'],
  ['notes', 'Note', 'border-ink/30'],
];

function Inspector({ row, position, total, onPrevious, onNext }) {
  const known = DETAILS.filter(([key]) => row.details[key] !== undefined);
  const messages = MESSAGE_GROUPS.flatMap(([key, label, line]) =>
    row[key].map((text) => ({ label, line, text })),
  );
  const entity = entityType(row);
  const advice = nextStep(row);
  const split = getSegments(row) !== null;
  const stepButton =
    'inline-flex min-h-11 cursor-pointer items-center gap-1 px-2 font-medium text-accent disabled:cursor-default disabled:text-slate-400 focus-visible:outline-2 focus-visible:outline-accent';

  return (
    <section aria-label="Details" className="min-w-0 border border-ink/15 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">
          Line {row.line}, {row.type}
          {entity && ` (${entity})`}
        </p>
        <StatusBadge status={row.status} />
      </div>
      {row.duplicateOf !== null && (
        <p className="mt-1 flex items-center gap-1.5 text-sm">
          <Copy aria-hidden="true" className="h-4 w-4 shrink-0" />
          Duplicate of line {row.duplicateOf}
        </p>
      )}

      <h3 className="mt-3 max-h-24 overflow-y-auto font-mono text-lg font-semibold break-all">
        {row.normalized}
      </h3>
      <p className="mt-1 max-h-24 overflow-y-auto text-sm text-slate-600">
        Entered: <span className="font-mono break-all whitespace-pre-wrap">{row.input}</span>
      </p>

      <div className="mt-5">
        {split ? (
          <CinVisualiser key={`${row.line}:${row.input}`} row={row} />
        ) : (
          <p className="border border-dashed border-ink/30 p-3 text-sm text-slate-700">
            This entry is not split into parts, because the positions cannot be trusted.
          </p>
        )}
      </div>

      {messages.length > 0 && (
        <ul className="mt-5 space-y-2 text-sm">
          {messages.map(({ label, line, text }, i) => (
            <li key={i} className={`border-l-4 pl-3 ${line}`}>
              <strong>{label}:</strong> <Message text={text} />
            </li>
          ))}
        </ul>
      )}
      {advice && (
        <p className="mt-3 text-sm">
          <strong>What to do:</strong> {advice}
        </p>
      )}
      {messages.length === 0 && <p className="mt-5 text-sm">No issues found in the format.</p>}

      <h4 className="mt-6 border-b border-ink/20 pb-1.5 font-serif text-lg">
        {row.status === STATUS.INVALID && known.length > 0
          ? 'Readable parts of an invalid number'
          : 'Decoded details'}
      </h4>
      {known.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600">Nothing decoded</p>
      ) : (
        <dl className="text-sm">
          {known.map(([key, label]) => (
            <div key={key} className="flex justify-between gap-4 border-b border-ink/10 py-2">
              <dt className="text-slate-600">{label}</dt>
              <dd className="text-right font-medium">{row.details[key]}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-4 flex items-center justify-between gap-2 text-sm">
        <button type="button" onClick={onPrevious} disabled={position === 0} className={stepButton}>
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          Previous
        </button>
        <span className="tabular-nums">
          {position + 1} of {total}
        </span>
        <button type="button" onClick={onNext} disabled={position === total - 1} className={stepButton}>
          Next
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}

export default memo(Inspector);
