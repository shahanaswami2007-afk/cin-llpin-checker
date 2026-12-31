// Display helpers: split an already-validated row into parts for the screen.
// Nothing here decides validity; it only reads the validator's result.

export const CIN_SEGMENTS = [
  { key: 'listing', label: 'Listing', start: 1, end: 1, meaning: 'Whether the company is listed on a stock exchange.', expected: 'One letter: L (listed) or U (unlisted).' },
  { key: 'industryCode', label: 'Industry code', start: 2, end: 6, meaning: 'A code for the business activity.', expected: 'Five digits.' },
  { key: 'state', label: 'State or registrar', start: 7, end: 8, meaning: 'The state or Registrar of Companies.', expected: 'Two letters, such as MH for Maharashtra.' },
  { key: 'year', label: 'Year of incorporation', start: 9, end: 12, meaning: 'The year the company was formed.', expected: 'Four digits, not later than this year.' },
  { key: 'companyType', label: 'Company type', start: 13, end: 15, meaning: 'The kind of company.', expected: 'Three letters, such as PTC for a private limited company.' },
  { key: 'registrationNumber', label: 'Registration number', start: 16, end: 21, meaning: 'The number given by the registrar.', expected: 'Six digits.' },
];

const tagFor = ({ start, end }) =>
  start === end ? `(character ${start})` : `(characters ${start}–${end})`;

const stateOf = (errors, warnings) => (errors.length ? 'error' : warnings.length ? 'warning' : 'ok');

// The validator tags a message with its character positions only when those
// positions can be trusted. An error without a tag means the structure is off
// (wrong length, space, hidden character), so we do not split at all.
function cinParts(row) {
  const reliable =
    row.normalized.length === 21 && row.errors.every((e) => /\(characters? [0-9]/.test(e));
  if (!reliable) return null;

  return CIN_SEGMENTS.map((segment) => {
    const tag = tagFor(segment);
    const errors = row.errors.filter((m) => m.includes(tag));
    const warnings = row.warnings.filter((m) => m.includes(tag));
    return {
      ...segment,
      value: row.normalized.slice(segment.start - 1, segment.end),
      decoded: row.details[segment.key],
      errors,
      warnings,
      state: stateOf(errors, warnings),
    };
  });
}

function llpinParts(row) {
  // Split only when there is exactly one plain hyphen with no spaces, and every
  // problem is about one of the two sides.
  if (!/^[^-\s]+-[^-\s]+$/.test(row.normalized)) return null;
  if (!row.errors.every((e) => /^(First|Second) part/.test(e))) return null;

  return row.normalized.split('-').map((value, i) => {
    const name = i === 0 ? 'First part' : 'Second part';
    const errors = row.errors.filter((m) => m.startsWith(name));
    return {
      key: name,
      label: name,
      meaning: i === 0 ? 'The letter part of the LLPIN.' : 'The number part of the LLPIN.',
      expected: i === 0 ? 'Three letters.' : 'Four digits.',
      value,
      errors,
      warnings: [],
      state: stateOf(errors, []),
    };
  });
}

// Returns the parts of a row, or null when splitting would be misleading.
export function getSegments(row) {
  if (row.type === 'CIN') return cinParts(row);
  if (row.type === 'LLPIN') return llpinParts(row);
  return null;
}

// One plain-language suggestion for a row that has a problem.
export function nextStep(row) {
  if (row.errors.length) {
    if (row.type === 'CIN') {
      return 'Copy the number again from the original document. A CIN has 21 characters and no spaces, for example L17110MH1973PLC019786.';
    }
    if (row.type === 'LLPIN') {
      return 'Copy the number again from the original document. An LLPIN is 3 letters, a hyphen and 4 digits, for example AAB-1234.';
    }
    return 'Check that the line holds one number only. A CIN has 21 characters and starts with L or U. An LLPIN looks like AAB-1234.';
  }
  if (row.warnings.length) {
    return 'A warning does not mean the number is wrong. Look it up on the Ministry of Corporate Affairs (MCA) website.';
  }
  return null;
}
