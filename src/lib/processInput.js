import { classify } from './classify.js';
import { normalize } from './normalize.js';
import { STATUS, validateCin } from './validateCin.js';
import { validateLlpin } from './validateLlpin.js';

export const MAX_LINES = 1000; // our own limit, counted in non-blank lines

function unrecognised(input) {
  const errors = ['Not recognised as a CIN (21 characters) or an LLPIN (like AAB-1234).'];
  if (/[\u200B-\u200D\u2060\uFEFF]/.test(input)) {
    errors.push('Contains a hidden character, often picked up when copying. Retype the number.');
  }
  return {
    type: 'Unrecognised',
    input,
    normalized: normalize(input),
    status: STATUS.INVALID,
    errors,
    warnings: [],
    notes: [],
    details: {},
  };
}

function validateLine(input, currentYear) {
  const type = classify(input);
  if (type === 'CIN') return validateCin(input, currentYear);
  if (type === 'LLPIN') return validateLlpin(input);
  return unrecognised(input);
}

function summarise(rows) {
  const count = (status) => rows.filter((row) => row.status === status).length;
  return {
    total: rows.length,
    valid: count(STATUS.VALID),
    needsReview: count(STATUS.REVIEW),
    invalid: count(STATUS.INVALID),
    duplicates: rows.filter((row) => row.duplicateOf !== null).length,
  };
}

// Turns the pasted text into result rows. Returns { error, rows, summary }.
export function processInput(text, currentYear) {
  const lines = text
    .split(/\r\n|\r|\n/)
    .map((input, index) => ({ input, line: index + 1 })) // number BEFORE removing blanks
    .filter(({ input }) => input.trim() !== '');

  const stop = (error) => ({ error, rows: [], summary: summarise([]) });
  if (lines.length === 0) return stop('Paste at least one CIN or LLPIN, one per line.');
  if (lines.length > MAX_LINES) {
    // Reject everything rather than silently checking only the first 1,000.
    return stop(
      `Found ${lines.length} lines. The limit is ${MAX_LINES}. Nothing was checked; split the list and try again.`,
    );
  }

  const firstSeen = new Map(); // normalized value -> first line number
  const rows = lines.map(({ input, line }) => {
    const result = validateLine(input, currentYear);
    const duplicateOf = firstSeen.get(result.normalized) ?? null;
    if (duplicateOf === null) firstSeen.set(result.normalized, line);
    return { line, ...result, duplicateOf };
  });

  return { error: null, rows, summary: summarise(rows) };
}
