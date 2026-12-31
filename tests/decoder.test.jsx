// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from '../src/App.jsx';
import CinVisualiser from '../src/components/CinVisualiser.jsx';
import { getSegments, nextStep } from '../src/lib/segments.js';
import { processInput } from '../src/lib/processInput.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.replaceState(null, '');
});

const CIN = 'L17110MH1973PLC019786';
const rowFor = (line) => processInput(line, 2026).rows[0];

describe('segment helper', () => {
  it('splits a CIN into six parts that agree with the validator', () => {
    const row = rowFor(CIN);
    const parts = getSegments(row);
    expect(parts.map((p) => p.value)).toEqual(['L', '17110', 'MH', '1973', 'PLC', '019786']);
    expect(parts.map((p) => p.value).join('')).toBe(row.normalized);
    for (const part of parts) expect(part.decoded).toBe(row.details[part.key]);
    expect(parts.every((p) => p.state === 'ok')).toBe(true);
  });

  // For each single fault, exactly the faulty part must be marked.
  it.each([
    ['X72900MH2016PTC281055', 0, 'error'],
    ['U729O0MH2016PTC281055', 1, 'error'],
    ['U72900M12016PTC281055', 2, 'error'],
    ['U72900ZZ2016PTC281055', 2, 'warning'],
    ['U72900MH2O16PTC281055', 3, 'error'],
    ['U72900MH2099PTC281055', 3, 'error'],
    ['U72900MH1849PTC281055', 3, 'warning'],
    ['U72900MH2016PT1281055', 4, 'error'],
    ['U72900MH2016XYZ281055', 4, 'warning'],
    ['U72900MH2016PTC28105A', 5, 'error'],
    ['U72900MH2016PTC000000', 5, 'warning'],
  ])('marks the right part of %s', (input, index, state) => {
    expect(getSegments(rowFor(input)).map((p) => p.state)).toEqual(
      [0, 1, 2, 3, 4, 5].map((i) => (i === index ? state : 'ok')),
    );
  });

  it('marks every faulty part, errors and warnings together', () => {
    const states = getSegments(rowFor('X72900ZZ2016PTC281055')).map((p) => p.state);
    expect(states).toEqual(['error', 'ok', 'warning', 'ok', 'ok', 'ok']);
  });

  it.each([
    ['too short', 'U72900MH2016PTC28105'],
    ['too long', 'U72900MH2016PTC2810555'],
    ['inner space', 'U72900 MH2016PTC28105'],
    ['hidden character inside', 'U72900MH\u200B016PTC281055'],
    ['hidden character at the start', `\uFEFF${CIN}`],
    ['hidden character at the end', `${CIN}\uFEFF`],
    ['unrecognised', 'HELLO'],
    ['LLPIN with two hyphens', 'AAB--1234'],
    ['LLPIN with a bad separator', 'AAB_1234'],
    ['LLPIN with inner space', 'A AB-1234'],
    ['LLPIN with a special dash and a bad digit', 'AAB\u201312O4'],
  ])('does not split: %s', (_, input) => {
    expect(getSegments(rowFor(input))).toBeNull();
  });

  it('splits an LLPIN into two parts and marks the wrong one', () => {
    expect(getSegments(rowFor('aab 1234')).map((p) => p.value)).toEqual(['AAB', '1234']);
    const parts = getSegments(rowFor('AAB-12O4'));
    expect(parts.map((p) => p.state)).toEqual(['ok', 'error']);
  });

  it('gives a next step for problems and none for clean rows', () => {
    expect(nextStep(rowFor(CIN))).toBeNull();
    expect(nextStep(rowFor('U72900ZZ2016PTC281055'))).toContain('does not mean the number is wrong');
    for (const input of ['U72900', 'AAB-12O4', 'HELLO']) expect(nextStep(rowFor(input))).toBeTruthy();
  });
});

describe('CIN visualiser', () => {
  const group = () => screen.getByRole('group');
  const parts = () => within(group()).getAllByRole('button');
  const explanation = () => screen.getByTestId('segment-explanation').textContent;

  it('opens on the first faulty part and explains it', () => {
    render(<CinVisualiser row={rowFor('U72900ZZ2016PTC281055')} />);
    expect(parts()).toHaveLength(6);
    expect(parts()[2].getAttribute('aria-pressed')).toBe('true');
    expect(parts()[2].getAttribute('aria-label')).toBe('State or registrar: ZZ, needs review');
    expect(explanation()).toContain('Characters 7 to 8');
    expect(explanation()).toContain('This part needs review.');
    expect(explanation()).toContain('Expected here:');
  });

  it('changes the explanation on click or tap', () => {
    render(<CinVisualiser row={rowFor(CIN)} />);
    fireEvent.click(parts()[3]);
    expect(explanation()).toContain('Year of incorporation');
    expect(explanation()).toContain('1973');
  });

  it('moves with the left and right arrow keys and stops at the ends', () => {
    render(<CinVisualiser row={rowFor(CIN)} />);
    fireEvent.keyDown(parts()[0], { key: 'ArrowLeft' });
    expect(parts()[0].getAttribute('aria-pressed')).toBe('true');
    fireEvent.keyDown(parts()[0], { key: 'ArrowRight' });
    expect(document.activeElement).toBe(parts()[1]);
    expect(parts().filter((b) => b.tabIndex === 0)).toEqual([parts()[1]]);
    expect(explanation()).toContain('Industry code');
  });

  it('renders nothing when the number cannot be split', () => {
    const { container } = render(<CinVisualiser row={rowFor('U72900')} />);
    expect(container.textContent).toBe('');
  });
});

// Pretend to be a wide screen or a phone.
function screenSize(isDesktop) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: isDesktop, addEventListener() {}, removeEventListener() {} })),
  );
  window.matchMedia = globalThis.matchMedia;
}

const INPUT = `${CIN}\nU72900ZZ2016PTC281055\nAAB-12O4`;
function checkList() {
  render(<App />);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: INPUT } });
  fireEvent.click(screen.getByRole('button', { name: 'Check Identifiers' }));
}
const listItems = () =>
  within(screen.getByRole('navigation', { name: 'Checked identifiers' })).getAllByRole('button');
const details = () => screen.queryByRole('region', { name: 'Details' });

describe('wide screen', () => {
  it('lists problems first and selects the first one', () => {
    screenSize(true);
    checkList();
    expect(listItems().map((b) => b.textContent.slice(0, 6))).toEqual(['Line 3', 'Line 2', 'Line 1']);
    expect(listItems()[0].getAttribute('aria-current')).toBe('true');
    expect(details().textContent).toContain('AAB-12O4');
  });

  it('moves the selection with arrow, Home and End keys', () => {
    screenSize(true);
    checkList();
    fireEvent.keyDown(listItems()[0], { key: 'ArrowDown' });
    expect(document.activeElement).toBe(listItems()[1]);
    expect(listItems()[1].getAttribute('aria-current')).toBe('true');
    expect(details().textContent).toContain('U72900ZZ2016PTC281055');
    fireEvent.keyDown(listItems()[1], { key: 'End' });
    expect(details().textContent).toContain(CIN);
    fireEvent.keyDown(listItems()[2], { key: 'Home' });
    expect(details().textContent).toContain('AAB-12O4');
    expect(listItems().filter((b) => b.tabIndex === 0)).toHaveLength(1);
  });

  it('steps with Previous and Next', () => {
    screenSize(true);
    checkList();
    expect(screen.getByRole('button', { name: 'Previous' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(details().textContent).toContain('2 of 3');
  });

  it('Edit list brings back the original text', () => {
    screenSize(true);
    checkList();
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Edit list' }));
    expect(screen.getByRole('textbox').value).toBe(INPUT);
  });
});

describe('phone navigation', () => {
  it('shows only the list until an entry is opened', () => {
    screenSize(false);
    checkList();
    expect(details()).toBeNull();
    expect(listItems()).toHaveLength(3);
  });

  it('opens details, then Back returns to the same scroll position and entry', async () => {
    screenSize(false);
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    checkList();
    vi.stubGlobal('scrollY', 640);
    fireEvent.click(listItems()[1]);

    expect(details().textContent).toContain('U72900ZZ2016PTC281055');
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
    const back = screen.getByRole('button', { name: 'Back to list' });
    expect(document.activeElement).toBe(back);

    fireEvent.click(back);
    await waitFor(() => expect(details()).toBeNull());
    expect(scrollTo).toHaveBeenLastCalledWith(0, 640);
    expect(document.activeElement).toBe(listItems()[1]);
  });

  it('closes details when the browser Back button is used', async () => {
    screenSize(false);
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    checkList();
    fireEvent.click(listItems()[0]);
    window.history.back();
    await waitFor(() => expect(details()).toBeNull());
  });

  it('arrow keys move focus without opening an entry', () => {
    screenSize(false);
    checkList();
    fireEvent.keyDown(listItems()[0], { key: 'ArrowDown' });
    expect(document.activeElement).toBe(listItems()[1]);
    expect(details()).toBeNull();
  });
});
