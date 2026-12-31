const BOM = '\uFEFF'; // tells Excel the file is UTF-8

// Also used by the results table, so the rule lives in one place.
export const entityType = (row) => {
  if (row.status === 'Invalid') return '';
  if (row.type === 'CIN') return 'Company';
  return row.type === 'LLPIN' ? 'LLP' : '';
};

// Messages use backticks for on-screen highlighting; they are not needed in a file.
const join = (messages) => messages.join(' ').replaceAll('`', '');

// [column heading, how to get the value from a result row]
const COLUMNS = [
  ['Line', (r) => r.line],
  ['Original input', (r) => r.input],
  ['Normalized value', (r) => r.normalized],
  ['Identifier type', (r) => r.type],
  ['Status (format check only)', (r) => r.status],
  ['Company or LLP', entityType],
  ['Listing', (r) => r.details.listing],
  ['State', (r) => r.details.state],
  ['Year of incorporation', (r) => r.details.year],
  ['Company type', (r) => r.details.companyType],
  ['Industry code', (r) => r.details.industryCode],
  ['Registration number', (r) => r.details.registrationNumber],
  ['Duplicate of line', (r) => r.duplicateOf],
  ['Errors', (r) => join(r.errors)],
  ['Warnings', (r) => join(r.warnings)],
  ['Notes', (r) => join(r.notes)],
];

function toCell(value) {
  let text = String(value ?? '');
  // Excel may run text starting with these as a formula. An apostrophe stops it.
  if (/^\s*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]/.test(text) || /^[\t\r\n]/.test(text)) {
    text = `'${text}`;
  } else if (/^0[0-9]+$/.test(text) || /^[0-9]{12,}$/.test(text)) {
    // A leading tab asks Excel to keep this as text (keeps zeros, avoids 1.2E+15).
    text = `\t${text}`;
  }
  // Quote every cell, doubling any quotes, so commas cannot split a cell.
  return `"${text.replaceAll('"', '""')}"`;
}

export function buildCsv(rows) {
  const header = COLUMNS.map(([title]) => toCell(title)).join(',');
  const body = rows.map((row) => COLUMNS.map(([, get]) => toCell(get(row))).join(','));
  return BOM + [header, ...body].join('\r\n') + '\r\n';
}

// Browser only: saves the CSV as a file on the user's device.
export function downloadCsv(rows, filename = 'cin-llpin-results.csv') {
  const blob = new Blob([buildCsv(rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
