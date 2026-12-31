// @vitest-environment jsdom
// Regression tests: a 21-character CIN with bad parts must not become "Unrecognised".
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../src/App.jsx';
import { classify } from '../src/lib/classify.js';
import { processInput } from '../src/lib/processInput.js';
import { getSegments } from '../src/lib/segments.js';

afterEach(cleanup);

const rowFor = (line) => processInput(line, 2026).rows[0];
const states = (row) => getSegments(row).map((part) => part.state);

describe('CIN candidates with invalid parts', () => {
  it.each([
    ['invalid first character', 'X72900MH2016PTC281055', ['character 1'], [0]],
    ['invalid company type', 'U72900MH2016PT1281055', ['characters 13–15'], [4]],
    ['first character and company type', 'X72900MH2016PT1281055', ['character 1', 'characters 13–15'], [0, 4]],
    ['five bad parts', 'X729O0MH2O16PT128105A', ['character 1', 'characters 2–6', 'characters 9–12', 'characters 13–15', 'characters 16–21'], [0, 1, 3, 4, 5]],
    ['punctuation in two parts', 'X72900MH2016PT-281055', ['character 1', 'characters 13–15'], [0, 4]],
    ['lowercase with outer spaces', '  x72900mh2016pt1281055  ', ['character 1', 'characters 13–15'], [0, 4]],
  ])('%s', (_, input, tags, badParts) => {
    const row = rowFor(input);
    expect(row.type).toBe('CIN');
    expect(row.status).toBe('Invalid');
    expect(row.errors).toHaveLength(tags.length);
    tags.forEach((tag, i) => expect(row.errors[i]).toContain(tag));
    expect(states(row)).toEqual([0, 1, 2, 3, 4, 5].map((i) => (badParts.includes(i) ? 'error' : 'ok')));
  });
});

describe('structures that must stay unsplit', () => {
  it.each([
    ['20 characters', 'X72900MH2016PT128105'],
    ['22 characters', 'X72900MH2016PT12810555'],
    ['20 characters, valid start', 'U72900MH2016PTC28105'],
    ['inner space', 'X72900 MH2016PT128105'],
    ['hidden character inside', 'X72900MH\u200B016PT1281055'],
    ['hidden character at the start', '\uFEFFX72900MH2016PT1281055'],
  ])('%s', (_, input) => {
    const row = rowFor(input);
    expect(row.status).toBe('Invalid');
    expect(getSegments(row)).toBeNull();
  });
});

describe('unrelated text stays Unrecognised', () => {
  it.each([
    'HELLO',
    'ABCDEFGHIJKLMNOPQRSTU', // 21 letters
    '123456789012345678901', // 21 digits
    'THISISARANDOMSENTENCE',
    'INVOICE-2026-00012345',
    'AB1234567890123456789',
    'TXN202612310000012345',
    'john.doe@example.comm',
    'https://example.com/a',
    'a8F3kQ9zLm2XpR7tVbN4c',
  ])('%s', (input) => {
    expect(classify(input)).toBe('UNRECOGNISED');
  });
});

describe('Decoder screen', () => {
  it('shows both bad parts in red with both errors', () => {
    render(<App />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'X72900MH2016PT1281055' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check Identifiers' }));

    const details = screen.getByRole('region', { name: 'Details' });
    const parts = within(within(details).getByRole('group')).getAllByRole('button');
    expect(parts).toHaveLength(6);
    const red = parts.filter((p) => p.className.includes('border-bad'));
    expect(red.map((p) => p.getAttribute('aria-label'))).toEqual([
      'Listing: X, invalid',
      'Company type: PT1, invalid',
    ]);
    expect(details.textContent).toContain('Line 1, CIN');
    expect(details.textContent).toContain('Listing status (character 1)');
    expect(details.textContent).toContain('Company type (characters 13–15)');
    expect(details.textContent).toContain('Invalid');
  });
});
