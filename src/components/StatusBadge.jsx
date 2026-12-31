import { CircleCheck, CircleX, TriangleAlert } from 'lucide-react';
import { STATUS } from '../lib/validateCin.js';

// Icon and words as well as colour, so the status never depends on colour alone.
export const STATUS_STYLE = {
  [STATUS.VALID]: { Icon: CircleCheck, text: 'text-ok', fill: 'bg-ok' },
  [STATUS.REVIEW]: { Icon: TriangleAlert, text: 'text-review', fill: 'bg-review' },
  [STATUS.INVALID]: { Icon: CircleX, text: 'text-bad', fill: 'bg-bad' },
};

export default function StatusBadge({ status }) {
  const { Icon, text } = STATUS_STYLE[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap ${text}`}>
      <Icon aria-hidden="true" className="h-4 w-4" />
      {status}
    </span>
  );
}
