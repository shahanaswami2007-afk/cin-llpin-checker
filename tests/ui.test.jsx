// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../src/App.jsx';
import * as csv from '../src/lib/exportCsv.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const CIN = 'L17110MH1973PLC019786';
const box = () => screen.getByRole('textbox', { name: 'CINs and LLPINs' });
const button = (name) => screen.getByRole('button', { name });
// The input folds away after a successful check, so reopen it as a user would.
const type = (value) => {
  const edit = screen.queryByRole('button', { name: 'Edit list' });
  if (edit) fireEvent.click(edit);
  fireEvent.change(box(), { target: { value } });
};
const check = (value) => {
  type(value);
  fireEvent.click(button('Check Identifiers'));
};
const list = () => screen.getByRole('navigation', { name: 'Checked identifiers' });
const items = () => within(list()).getAllByRole('button');
// Selects the entry for a pasted line and returns the details panel.
const inspect = (line) => {
  const item = items().find((el) => new RegExp(`^Line ${line}\\b`).test(el.textContent));
  fireEvent.click(item);
  return screen.getByRole('region', { name: 'Details' });
};
const card = (label) =>
  screen.getByText(label, { selector: 'dt' }).parentElement.querySelector('dd').textContent;

describe('before checking', () => {
  it('shows the heading, disclaimer and empty state, with no results', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('CIN and LLPIN Checker');
    expect(screen.getByText('This checks format only.')).toBeTruthy();
    expect(screen.getByText('No results yet')).toBeTruthy();
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Download CSV' })).toBeNull();
  });
});

describe('errors', () => {
  it.each(['', '   \n\n'])('shows a message for empty input %j', (value) => {
    render(<App />);
    check(value);
    expect(screen.getByRole('alert').textContent).toContain('at least one');
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('refuses more than 1,000 lines and shows no results', () => {
    render(<App />);
    check(Array(1001).fill('AAB-1234').join('\n'));
    expect(screen.getByRole('alert').textContent).toContain('Found 1001 lines');
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(box().value.split('\n')).toHaveLength(1001); // nothing was cut
  });

  it('removes old results when a new check fails', () => {
    render(<App />);
    check(CIN);
    check('');
    expect(screen.queryByRole('navigation')).toBeNull();
  });
});

describe('results', () => {
  it('shows counts, one row per line and decoded details', () => {
    render(<App />);
    check(`${CIN}\n\nAAB 1234\naab-1234\nU72900ZZ2016PTC281055\nHELLO`);

    expect(card('Total identifiers')).toBe('5');
    expect(card('Valid Format')).toBe('3');
    expect(card('Needs Review')).toBe('1');
    expect(card('Invalid')).toBe('1');
    expect(card('Duplicates')).toBe('1');

    expect(items()).toHaveLength(5);

    let panel = inspect(1);
    for (const value of ['Listed', 'Maharashtra', '1973', 'Public Limited Company', 'Company']) {
      expect(panel.textContent).toContain(value);
    }
    panel = inspect(3);
    expect(panel.textContent).toContain('LLPIN (LLP)');
    expect(panel.textContent).toContain('AAB 1234');
    expect(panel.textContent).toContain('AAB-1234');
    expect(panel.textContent).toContain('Not encoded in LLPIN');
    expect(panel.textContent).toContain('Replaced the space with a hyphen.');
    expect(inspect(4).textContent).toContain('Duplicate of line 3');
    expect(inspect(5).textContent).toContain('Warning:');
    panel = inspect(6);
    expect(panel.textContent).toContain('Error:');
    expect(panel.textContent).toContain('Nothing decoded');
  });

  it('labels the readable parts of an invalid CIN', () => {
    render(<App />);
    check('X17110MH1973PLC019786');
    expect(inspect(1).textContent).toContain('Readable parts of an invalid number');
  });

  it('shows pasted markup as plain text', () => {
    render(<App />);
    check('<img src=x onerror=alert(1)>');
    expect(document.querySelector('img')).toBeNull();
    expect(inspect(1).textContent).toContain('<img src=x onerror=alert(1)>');
  });
});

describe('buttons', () => {
  it('Clear empties the box, results and errors', () => {
    render(<App />);
    check(CIN);
    fireEvent.click(button('Clear'));
    expect(box().value).toBe('');
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.getByText('No results yet')).toBeTruthy();
    check('');
    fireEvent.click(button('Clear'));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('Load examples fills the box, ready to check', () => {
    render(<App />);
    fireEvent.click(button('Load examples'));
    fireEvent.click(button('Check Identifiers'));
    expect(items()).toHaveLength(6);
  });

  it('Download CSV passes the shown results to the export function', () => {
    const download = vi.spyOn(csv, 'downloadCsv').mockImplementation(() => {});
    render(<App />);
    check(`${CIN}\nAAB-1234`);
    fireEvent.click(button('Download CSV'));
    expect(download).toHaveBeenCalledOnce();
    expect(download.mock.calls[0][0].map((r) => r.normalized)).toEqual([CIN, 'AAB-1234']);
  });

  it('warns when the text no longer matches the results', () => {
    render(<App />);
    check(CIN);
    expect(screen.queryByText(/You changed the text/)).toBeNull();
    type(`${CIN}\nAAB-1234`);
    expect(screen.getByText(/You changed the text/)).toBeTruthy();
    fireEvent.click(button('Check Identifiers'));
    expect(screen.queryByText(/You changed the text/)).toBeNull();
  });
});
