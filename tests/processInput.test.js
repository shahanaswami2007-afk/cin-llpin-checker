import { describe, it, expect } from 'vitest';
import { processInput, MAX_LINES } from '../src/lib/processInput.js';

const CIN = 'U72900MH2016PTC281055';
const run = (lines) => processInput(lines.join('\n'), 2026);

describe('multiple lines', () => {
  it('routes each line to the right validator', () => {
    const { rows, error } = run([CIN, 'AAB-1234', 'HELLO', 'U72900ZZ2016PTC281055']);
    expect(error).toBeNull();
    expect(rows.map((r) => [r.type, r.status])).toEqual([
      ['CIN', 'Valid Format'],
      ['LLPIN', 'Valid Format'],
      ['Unrecognised', 'Invalid'],
      ['CIN', 'Needs Review'],
    ]);
  });

  it('skips blank lines but keeps original line numbers', () => {
    const { rows, summary } = run(['', CIN, '   ', '\t', 'AAB-1234', '']);
    expect(rows.map((r) => r.line)).toEqual([2, 5]);
    expect(summary.total).toBe(2);
  });

  it('keeps the original input exactly', () => {
    const { rows } = run(['  aab 1234  ']);
    expect(rows[0].input).toBe('  aab 1234  ');
    expect(rows[0].normalized).toBe('AAB-1234');
  });

  it.each([
    ['Windows', '\r\n'],
    ['old Mac', '\r'],
    ['Unix', '\n'],
  ])('handles %s line endings', (_, ending) => {
    const { rows } = processInput(`${CIN}${ending}${ending}AAB-1234`, 2026);
    expect(rows.map((r) => r.line)).toEqual([1, 3]);
    expect(rows[0].status).toBe('Valid Format');
  });

  it('does not split one line containing two numbers', () => {
    const { rows } = run([`${CIN}, AAB-1234`]);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('Invalid');
  });

  it('explains a hidden character on an unrecognised line', () => {
    const { rows } = run(['\u200B']);
    expect(rows[0].errors.join()).toContain('hidden character');
  });

  it.each([[''], ['\n\n   \n']])('shows an error for empty input %j', (text) => {
    const result = processInput(text);
    expect(result.error).toContain('at least one');
    expect(result.rows).toEqual([]);
    expect(result.summary.total).toBe(0);
  });
});

describe('line limit', () => {
  const many = (n) => Array(n).fill('AAB-1234');

  it(`accepts exactly ${MAX_LINES} non-blank lines, even with blanks between`, () => {
    const { rows, error } = processInput(many(MAX_LINES).join('\n\n'));
    expect(error).toBeNull();
    expect(rows).toHaveLength(1000);
  });

  it('rejects 1,001 lines and checks nothing', () => {
    const { rows, error, summary } = run(many(MAX_LINES + 1));
    expect(error).toContain('Found 1001 lines');
    expect(rows).toEqual([]);
    expect(summary.total).toBe(0);
  });

  it('handles one very long line', () => {
    const long = 'U'.repeat(100000);
    const { rows } = run([long]);
    expect(rows[0].status).toBe('Invalid');
    expect(rows[0].input).toHaveLength(100000);
  });
});

describe('duplicates', () => {
  it('matches after normalization and points to the first line', () => {
    const { rows } = run(['AAB-1234', '', 'aab1234', '  AAB \u2013 1234 ']);
    expect(rows.map((r) => r.duplicateOf)).toEqual([null, 1, 1]);
  });

  it('matches CINs that differ only in case and outer spaces', () => {
    const { rows } = run([CIN, `  ${CIN.toLowerCase()} `]);
    expect(rows[1].duplicateOf).toBe(1);
  });

  it('keeps each status and counts duplicates in the totals', () => {
    const { rows, summary } = run([
      CIN,
      CIN,
      'HELLO',
      'hello',
      'U72900ZZ2016PTC281055',
      'U72900ZZ2016PTC281055',
    ]);
    expect(rows[1].status).toBe('Valid Format');
    expect(rows[3].status).toBe('Invalid');
    expect(rows[5].status).toBe('Needs Review');
    expect(summary).toEqual({ total: 6, valid: 2, needsReview: 2, invalid: 2, duplicates: 3 });
  });

  it('does not treat a malformed value as a copy of a good one', () => {
    const { rows } = run(['AAB-1234', 'AAB--1234', 'AAB_1234', 'AAB-1235']);
    expect(rows.every((r) => r.duplicateOf === null)).toBe(true);
  });
});
