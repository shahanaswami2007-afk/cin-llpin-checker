import { STATUS } from '../lib/validateCin.js';
import { STATUS_STYLE } from './StatusBadge.jsx';

const PARTS = [
  ['invalid', STATUS.INVALID],
  ['needsReview', STATUS.REVIEW],
  ['valid', STATUS.VALID],
];

export default function StatusBar({ summary }) {
  const attention = summary.invalid + summary.needsReview;
  const headline = attention
    ? `${attention} of ${summary.total} need${attention === 1 ? 's' : ''} your attention`
    : `All ${summary.total} passed the format check`;

  return (
    <div>
      <h2 id="results-heading" className="font-serif text-3xl leading-tight sm:text-4xl">
        {headline}
      </h2>
      {/* The bar is a picture of the numbers listed under it. */}
      <div aria-hidden="true" className="mt-4 flex h-3 gap-0.5">
        {PARTS.filter(([key]) => summary[key] > 0).map(([key, status]) => (
          <span
            key={key}
            className={`min-w-2 ${STATUS_STYLE[status].fill}`}
            style={{ flexGrow: summary[key], flexBasis: 0 }}
          />
        ))}
      </div>
      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        {PARTS.map(([key, status]) => (
          <div key={key} className={`flex items-baseline gap-1.5 ${STATUS_STYLE[status].text}`}>
            <dt>{status}</dt>
            <dd className="text-lg font-semibold tabular-nums">{summary[key]}</dd>
          </div>
        ))}
        {[
          ['total', 'Total identifiers'],
          ['duplicates', 'Duplicates'],
        ].map(([key, label]) => (
          <div key={key} className="flex items-baseline gap-1.5 text-slate-600 first-of-type:sm:ml-auto">
            <dt>{label}</dt>
            <dd className="text-lg font-semibold tabular-nums">{summary[key]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
