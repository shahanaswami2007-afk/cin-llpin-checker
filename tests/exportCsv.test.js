import { describe, it, expect, vi, afterEach } from 'vitest';
import { buildCsv, downloadCsv } from '../src/lib/exportCsv.js';
import { processInput } from '../src/lib/processInput.js';

// A small CSV reader, so the tests check what a spreadsheet would actually see.
function parse(csv) {
  const rows = [[]];
  const pattern = /"((?:[^"]|"")*)"(,|\r\n)/gy;
  let match;
  let read = 1; // skip the BOM
  pattern.lastIndex = read;
  while ((match = pattern.exec(csv))) {
    rows.at(-1).push(match[1].replaceAll('""', '"'));
    if (match[2] === '\r\n') rows.push([]);
    read = pattern.lastIndex;
  }
  expect(read).toBe(csv.length); // fails if any part is not properly quoted
  rows.pop();
  return rows;
}

// Turns lines into CSV records keyed by column heading.
function records(lines) {
  const [header, ...rows] = parse(buildCsv(processInput(lines.join('\n'), 2026).rows));
  return rows.map((row) => Object.fromEntries(header.map((h, i) => [h, row[i]])));
}

describe('CSV content', () => {
  it('has a UTF-8 marker, Windows line endings and the expected columns', () => {
    const csv = buildCsv([]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv.endsWith('\r\n')).toBe(true);
    expect(parse(csv)).toEqual([
      [
        'Line',
        'Original input',
        'Normalized value',
        'Identifier type',
        'Status (format check only)',
        'Company or LLP',
        'Listing',
        'State',
        'Year of incorporation',
        'Company type',
        'Industry code',
        'Registration number',
        'Duplicate of line',
        'Errors',
        'Warnings',
        'Notes',
      ],
    ]);
  });

  it('exports every row in order, including duplicates and invalid lines', () => {
    const out = records(['AAB-1234', '', 'aab1234', 'HELLO']);
    expect(out.map((r) => r.Line)).toEqual(['1', '3', '4']);
    expect(out[1]['Duplicate of line']).toBe('1');
    expect(out[2]['Status (format check only)']).toBe('Invalid');
    expect(out[2].Errors).toContain('Not recognised');
  });

  it('includes decoded CIN details', () => {
    const [r] = records(['L17110MH1973PLC019786']);
    expect(r).toMatchObject({
      'Company or LLP': 'Company',
      Listing: 'Listed',
      State: 'Maharashtra',
      'Year of incorporation': '1973',
      'Company type': 'Public Limited Company',
      'Industry code': '17110',
      'Registration number': '\t019786',
    });
  });

  it('includes warnings, notes and errors without backticks', () => {
    const out = records(['U72900ZZ2016PTC281055', 'AAB1234', 'AAB-12O4']);
    expect(out[0].Warnings).toContain('ZZ is not in');
    expect(out[1].Notes).toBe('Added the missing hyphen.');
    expect(out[2].Errors).toContain('Second part: 12O4');
    expect(out[2]['Company or LLP']).toBe('');
    expect(JSON.stringify(out)).not.toContain('`');
  });

  it('keeps commas and quotes inside one cell', () => {
    const [r] = records(['abc,"def",ghi']);
    expect(r['Original input']).toBe('abc,"def",ghi');
  });
});

describe('formula injection protection', () => {
  it.each([
    '=1+1',
    '+1+1',
    '-1+1',
    '@SUM(A1)',
    '  =HYPERLINK("http://example.com","x")',
    '\t=1+1',
    '\uFF1D1+1',
  ])('neutralises %j', (input) => {
    const [r] = records([input]);
    expect(r['Original input']).toBe(`'${input}`);
  });

  it('protects every cell of every row', () => {
    const out = records(['=cmd', '+a', '-b', '@c', 'AAB-1234']);
    for (const value of out.flatMap(Object.values)) {
      expect(value).not.toMatch(/^\s*[=+\-@]/);
    }
  });

  it('leaves normal identifiers unchanged', () => {
    const [r] = records(['AAB-1234']);
    expect(r['Original input']).toBe('AAB-1234');
  });

  it.each(['000123', '123456789012345'])('keeps the number %s as text', (input) => {
    expect(records([input])[0]['Original input']).toBe(`\t${input}`);
  });
});

describe('download', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('creates a named .csv file and clicks the link', async () => {
    const link = { click: vi.fn(), remove: vi.fn() };
    let blob;
    vi.stubGlobal('document', { createElement: () => link, body: { appendChild: vi.fn() } });
    vi.stubGlobal('URL', {
      createObjectURL: (b) => {
        blob = b;
        return 'blob:test';
      },
      revokeObjectURL: vi.fn(),
    });

    downloadCsv(processInput('AAB-1234').rows);

    expect(link.download).toBe('cin-llpin-results.csv');
    expect(link.href).toBe('blob:test');
    expect(link.click).toHaveBeenCalledOnce();
    expect(blob.type).toBe('text/csv;charset=utf-8');
    expect([...new Uint8Array(await blob.arrayBuffer())].slice(0, 3)).toEqual([0xef, 0xbb, 0xbf]);
  });
});
