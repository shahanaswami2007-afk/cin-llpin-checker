import { describe, it, expect } from 'vitest';
import { validateLlpin } from '../src/lib/validateLlpin.js';

const messages = (r) => r.errors.join(' | ');

describe('LLPIN: accepted', () => {
  it.each([
    ['AAB-1234', []],
    ['aab-1234', []],
    ['  AAB-1234  ', []],
    ['AAB1234', ['Added the missing hyphen.']],
    ['AAB 1234', ['Replaced the space with a hyphen.']],
    ['AAB   1234', ['Replaced the space with a hyphen.']],
    ['AAB - 1234', ['Removed spaces around the hyphen.']],
    ['AAB- 1234', ['Removed spaces around the hyphen.']],
    ['AAB\u20131234', ['Changed a long or special dash to a hyphen.']],
    ['AAB\u20141234', ['Changed a long or special dash to a hyphen.']],
    [
      'AAB \u2013 1234',
      ['Changed a long or special dash to a hyphen.', 'Removed spaces around the hyphen.'],
    ],
  ])('%j', (input, notes) => {
    const r = validateLlpin(input);
    expect(r.status).toBe('Valid Format');
    expect(r.normalized).toBe('AAB-1234');
    expect(r.input).toBe(input);
    expect(r.errors).toEqual([]);
    expect(r.notes).toEqual(notes);
  });

  it.each(['\u2010', '\u2011', '\u2012', '\u2013', '\u2014', '\u2015', '\u2212'])(
    'accepts dash %j',
    (dash) => {
      expect(validateLlpin(`AAB${dash}1234`).normalized).toBe('AAB-1234');
    },
  );

  it('says state, year and listing are not available', () => {
    expect(validateLlpin('AAB-1234').details).toEqual({
      listing: 'Not applicable',
      state: 'Not encoded in LLPIN',
      year: 'Not encoded in LLPIN',
      companyType: 'LLP',
    });
  });
});

describe('LLPIN: rejected', () => {
  it.each([
    ['AAB_1234', '`_` is not allowed'],
    ['AAB/1234', '`/` is not allowed'],
    ['AAB.1234', '`.` is not allowed'],
    ['AAB--1234', 'Found 2 hyphens'],
    ['AAB\u2013-1234', 'Found 2 hyphens'],
    ['A AB-1234', 'space between the letters'],
    ['A AB1234', 'space between the letters'],
    ['AAB-12 34', 'space between the digits'],
    ['AAB12 34', 'space between the digits'],
    ['AB-1234', '`AB` must be exactly 3 letters'],
    ['AAAB-1234', '`AAAB` must be exactly 3 letters'],
    ['A0B-1234', 'Check for 0 typed instead of O'],
    ['-1234', '`(empty)` must be exactly 3 letters'],
    ['AAB-123', '`123` must be exactly 4 digits'],
    ['AAB-12345', '`12345` must be exactly 4 digits'],
    ['AAB-12O4', 'Check for O typed instead of 0'],
    ['AAB12O4', 'Check for O typed instead of 0'],
    ['AAB-', '`(empty)` must be exactly 4 digits'],
    ['1234-AAB', 'First part'],
    ['\uFEFFAAB-1234', 'hidden character'],
    ['AAB-1234\uFEFF', 'hidden character'],
    ['AAB\u200B-1234', 'hidden character'],
    ['   ', 'Nothing was entered'],
  ])('%j', (input, text) => {
    const r = validateLlpin(input);
    expect(r.status).toBe('Invalid');
    expect(messages(r)).toContain(text);
    expect(r.details).toEqual({});
  });

  it('reports both parts when both are wrong', () => {
    expect(validateLlpin('AB-12').errors).toHaveLength(2);
  });
});
