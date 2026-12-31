import { STATUS } from './validateCin.js';

export const GROUP_ORDER = [STATUS.INVALID, STATUS.REVIEW, STATUS.VALID];

// Problems first; inside each group, rows stay in the order they were pasted.
export function groupByFinding(rows) {
  return GROUP_ORDER.map((status) => ({
    status,
    rows: rows.filter((row) => row.status === status),
  })).filter((group) => group.rows.length > 0);
}
