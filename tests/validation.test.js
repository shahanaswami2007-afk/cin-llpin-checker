import { describe, it, expect } from 'vitest';
import { classify } from '../src/lib/classify.js';
import { validateCin } from '../src/lib/validateCin.js';
import { normalize } from '../src/lib/normalize.js';
import { STATE_CODES } from '../src/data/stateCodes.js';
import { COMPANY_TYPES } from '../src/data/companyTypes.js';

const YEAR = 2026;
const check = (value) => validateCin(value, YEAR);
const messages = (r) => [...r.errors, ...r.warnings].join(' | ');

describe('classification', () => {
  it.each([
    ['L17110MH1973PLC019786', 'CIN'],
    [' u72900mh2016ptc281055 ', 'CIN'],
    ['U72900MH2016PTC28105', 'CIN'],
    ['17110MH1973PLC019786', 'CIN'],
    ['U72900 MH2016PTC281055', 'CIN'],
    ['AAB-1234', 'LLPIN'],
    ['aab1234', 'LLPIN'],
    ['AAB_1234', 'LLPIN'],
    ['AAB--1234', 'LLPIN'],
    ['A AB-1234', 'LLPIN'],
    ['AAB-12345', 'LLPIN'],
    ['AAB-12O4', 'LLPIN'],
    ['HELLO', 'UNRECOGNISED'],
    ['12345', 'UNRECOGNISED'],
    ['F01234', 'UNRECOGNISED'],
    ['', 'UNRECOGNISED'],
  ])('%j -> %s', (input, expected) => {
    expect(classify(input)).toBe(expected);
  });
});

describe('CIN: accepted', () => {
  it('decodes every part', () => {
    const r = check('L17110MH1973PLC019786');
    expect(r.status).toBe('Valid Format');
    expect(r.details).toEqual({
      listing: 'Listed',
      industryCode: '17110',
      state: 'Maharashtra',
      year: '1973',
      companyType: 'Public Limited Company',
      registrationNumber: '019786',
    });
  });

  it('accepts lowercase and outer spaces', () => {
    const r = check('  u22212ur2015ptc001847  ');
    expect(r.status).toBe('Valid Format');
    expect(r.normalized).toBe('U22212UR2015PTC001847');
    expect(r.details.state).toBe('Uttarakhand');
    expect(r.details.listing).toBe('Unlisted');
  });

  it('accepts every state code in the list', () => {
    for (const code of Object.keys(STATE_CODES)) {
      expect(check(`U72900${code}2016PTC281055`).status).toBe('Valid Format');
    }
    expect(Object.keys(STATE_CODES)).toHaveLength(47);
  });

  it('accepts every company type in the list', () => {
    for (const code of Object.keys(COMPANY_TYPES)) {
      expect(check(`U72900MH2016${code}281055`).status).toBe('Valid Format');
    }
    expect(Object.keys(COMPANY_TYPES)).toHaveLength(13);
  });

  it('accepts the current year and 1850', () => {
    expect(check('U72900MH2026PTC281055').status).toBe('Valid Format');
    expect(check('U72900MH1850PTC281055').status).toBe('Valid Format');
  });

  it('only adds a note for L with a private type', () => {
    const r = check('L72900MH2016PTC281055');
    expect(r.status).toBe('Valid Format');
    expect(r.notes).toHaveLength(1);
  });
});

describe('CIN: needs review', () => {
  it.each([
    ['unknown state', 'U72900ZZ2016PTC281055', 'State code'],
    ['unknown company type', 'U72900MH2016XYZ281055', 'Company type'],
    ['very early year', 'U72900MH1849PTC281055', 'unusually early'],
    ['zero registration number', 'U72900MH2016PTC000000', '000000'],
  ])('%s', (_, input, text) => {
    const r = check(input);
    expect(r.status).toBe('Needs Review');
    expect(r.errors).toEqual([]);
    expect(messages(r)).toContain(text);
  });

  it('gives a hint for UK', () => {
    expect(messages(check('U72900UK2016PTC281055'))).toContain('`UR` and `UT`');
  });
});

describe('CIN: invalid', () => {
  it.each([
    ['empty', '   ', 'Nothing was entered'],
    ['too short', 'U72900MH2016PTC28105', 'found 20 characters'],
    ['too long', 'U72900MH2016PTC2810555', 'found 22 characters'],
    ['very long', 'U'.repeat(10000), 'found 10000 characters'],
    ['inner space', 'U72900 MH2016PTC281055', 'space'],
    ['hidden character', 'U72900MH2016PTC281055\u200B1', 'hidden character'],
    ['wrong first letter', 'X72900MH2016PTC281055', 'character 1'],
    ['letter in industry code', 'U729O0MH2016PTC281055', 'Industry code'],
    ['digit in state', 'U72900M12016PTC281055', 'State code'],
    ['O in year', 'U72900MH2O16PTC281055', 'O typed instead of 0'],
    ['future year', 'U72900MH2027PTC281055', 'in the future'],
    ['digit in company type', 'U72900MH2016PT1281055', 'Company type'],
    ['letter in registration', 'U72900MH2016PTC28105A', 'Registration number'],
    ['punctuation', 'U72900-H2016PTC281055', 'State code'],
  ])('%s', (_, input, text) => {
    const r = check(input);
    expect(r.status).toBe('Invalid');
    expect(messages(r)).toContain(text);
  });

  it('lists errors and warnings together', () => {
    const r = check('X72900ZZ2016PTC281055');
    expect(r.status).toBe('Invalid');
    expect(r.errors).toHaveLength(1);
    expect(r.warnings).toHaveLength(1);
  });

  it('does not decode anything when the length is wrong', () => {
    expect(check('U72900MH2016').details).toEqual({});
  });
});

describe('CIN: hidden characters and outer spaces', () => {
  const cin = 'U72900MH2016PTC281055';

  it.each([
    ['\\uFEFF at the beginning', `\uFEFF${cin}`],
    ['\\uFEFF at the end', `${cin}\uFEFF`],
    ['\\u200B inside', `${cin.slice(0, 8)}\u200B${cin.slice(8)}`],
  ])('flags %s', (_, input) => {
    const r = check(input);
    expect(r.status).toBe('Invalid');
    expect(messages(r)).toContain('hidden character');
  });

  it('still accepts normal outer spaces', () => {
    const r = check(`   ${cin}   `);
    expect(r.status).toBe('Valid Format');
    expect(r.normalized).toBe(cin);
  });
});

// Expected names are typed out here on purpose. If they were read from the
// data files, a wrong name there would also change the expected answer.
const EXPECTED_STATES = {
  AN: 'Andaman and Nicobar Islands',
  AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh',
  AS: 'Assam',
  BR: 'Bihar',
  CH: 'Chandigarh',
  CT: 'Chhattisgarh',
  DC: 'Delhi (RoC Delhi-II)',
  DD: 'Daman and Diu',
  DL: 'Delhi',
  DN: 'Dadra and Nagar Haveli',
  GA: 'Goa',
  GJ: 'Gujarat',
  HP: 'Himachal Pradesh',
  HR: 'Haryana',
  JH: 'Jharkhand',
  JK: 'Jammu and Kashmir',
  KA: 'Karnataka',
  KL: 'Kerala',
  LD: 'Lakshadweep',
  LH: 'Ladakh',
  ME: 'Maharashtra (RoC Nagpur)',
  MH: 'Maharashtra',
  ML: 'Meghalaya',
  MN: 'Manipur',
  MP: 'Madhya Pradesh',
  MR: 'Maharashtra (RoC Mumbai-II, Navi Mumbai)',
  MZ: 'Mizoram',
  NL: 'Nagaland',
  OD: 'Odisha',
  OR: 'Odisha',
  PB: 'Punjab',
  PN: 'Maharashtra (RoC Pune)',
  PY: 'Puducherry',
  RJ: 'Rajasthan',
  SK: 'Sikkim',
  TG: 'Telangana',
  TN: 'Tamil Nadu',
  TR: 'Tripura',
  TS: 'Telangana',
  TZ: 'Tamil Nadu (RoC Coimbatore)',
  UP: 'Uttar Pradesh',
  UR: 'Uttarakhand',
  UT: 'Uttarakhand',
  UW: 'Uttar Pradesh (RoC Uttar Pradesh-II, Noida)',
  WB: 'West Bengal',
  WR: 'West Bengal (RoC Kolkata-II)',
};

const PRIVATE_TYPES = {
  PTC: 'Private Limited Company',
  OPC: 'One Person Company',
  FTC: 'Private Limited Subsidiary of a Foreign Company',
  GAT: 'Guarantee and Association Company (Private)',
  ULT: 'Unlimited Liability Company (Private)',
};

const OTHER_TYPES = {
  PLC: 'Public Limited Company',
  GOI: 'Government Company (Central / Union)',
  SGC: 'Government Company (State)',
  FLC: 'Public Limited Foreign Company (incorporated in India)',
  GAP: 'Guarantee and Association Company (Public)',
  ULL: 'Unlimited Liability Company (Public)',
  NPL: 'Section 8 / Section 25 Not-for-profit Company',
  PLN: 'Nidhi Company (Public)',
};

describe('decoded state names', () => {
  it('covers exactly the codes in the data file', () => {
    expect(Object.keys(STATE_CODES).sort()).toEqual(Object.keys(EXPECTED_STATES).sort());
  });

  it.each(Object.entries(EXPECTED_STATES))('%s -> %s', (code, name) => {
    expect(check(`U72900${code}2016PTC281055`).details.state).toBe(name);
  });
});

describe('decoded company type names', () => {
  const all = { ...PRIVATE_TYPES, ...OTHER_TYPES };

  it('covers exactly the codes in the data file', () => {
    expect(Object.keys(COMPANY_TYPES).sort()).toEqual(Object.keys(all).sort());
  });

  it.each(Object.entries(all))('%s -> %s', (code, name) => {
    expect(check(`U72900MH2016${code}281055`).details.companyType).toBe(name);
  });
});

describe('listed and unlisted behaviour', () => {
  it.each(Object.keys(PRIVATE_TYPES))('L with private type %s adds a note', (code) => {
    const r = check(`L72900MH2016${code}281055`);
    expect(r.status).toBe('Valid Format');
    expect(r.details.listing).toBe('Listed');
    expect(r.notes).toHaveLength(1);
    expect(r.notes[0]).toContain(`\`${code}\``);
  });

  it.each(Object.keys(OTHER_TYPES))('L with other type %s has no note', (code) => {
    const r = check(`L72900MH2016${code}281055`);
    expect(r.details.listing).toBe('Listed');
    expect(r.notes).toEqual([]);
  });

  it.each(Object.keys({ ...PRIVATE_TYPES, ...OTHER_TYPES }))('U with %s has no note', (code) => {
    const r = check(`U72900MH2016${code}281055`);
    expect(r.details.listing).toBe('Unlisted');
    expect(r.notes).toEqual([]);
  });
});

describe('state hints', () => {
  it.each([
    ['UK', 'For Uttarakhand, our list has `UR` and `UT`.'],
    ['CG', 'For Chhattisgarh, our list has `CT`.'],
    ['LA', 'For Ladakh, our list has `LH`.'],
  ])('%s', (code, hint) => {
    const r = check(`U72900${code}2016PTC281055`);
    expect(r.status).toBe('Needs Review');
    expect(messages(r)).toContain(hint);
  });
});

describe('non-digit characters in the year', () => {
  it.each(['20A6', '20l6', '201B', 'ABCD', '20-6', '20.6', '+201', '1e03'])('%s', (year) => {
    const r = check(`U72900MH${year}PTC281055`);
    expect(r.status).toBe('Invalid');
    expect(messages(r)).toContain('must be 4 digits');
    expect(r.details.year).toBeUndefined();
  });
});

describe('hidden characters at every position', () => {
  const cin = 'U72900MH2016PTC281055';

  describe.each([
    ['U+200B', '\u200B'],
    ['U+200C', '\u200C'],
    ['U+200D', '\u200D'],
    ['U+2060', '\u2060'],
    ['U+FEFF', '\uFEFF'],
  ])('%s', (_, hidden) => {
    it.each([
      ['start', hidden + cin],
      ['middle', cin.slice(0, 8) + hidden + cin.slice(8)],
      ['end', cin + hidden],
    ])('%s', (__, input) => {
      const r = check(input);
      expect(r.status).toBe('Invalid');
      expect(messages(r)).toContain('hidden character');
    });
  });

  // These are rejected by the length check, without the "hidden character" message.
  it.each([
    ['U+200E', '\u200E'],
    ['U+202A', '\u202A'],
    ['U+00AD', '\u00AD'],
  ])('%s is still Invalid', (_, hidden) => {
    expect(check(cin + hidden).status).toBe('Invalid');
  });
});

describe('classification: cut-off CINs', () => {
  it.each(['U7', 'L17110', 'U72900MH20', 'u72900mh2016'])('%s -> CIN', (input) => {
    expect(classify(input)).toBe('CIN');
  });
});

describe('classification: length limit for malformed LLPINs', () => {
  it.each([
    ['AB12345678', 'LLPIN'], // 10 letters and digits: still treated as an LLPIN
    ['AB123456789', 'UNRECOGNISED'], // 11: too long
    ['AAB-123456789012', 'UNRECOGNISED'],
  ])('%s -> %s', (input, expected) => {
    expect(classify(input)).toBe(expected);
  });
});

describe('unusual Unicode characters', () => {
  it.each([
    ['U+017F long s', '\u017F'],
    ['U+0131 dotless i', '\u0131'],
    ['U+FB01 fi ligature', '\uFB01'],
  ])('%s is not turned into ordinary letters', (_, character) => {
    expect(normalize(character)).toBe(character);
  });

  it('does not accept a long s in place of S', () => {
    const r = check('U62013T\u017F2026PTC220405');
    expect(r.status).toBe('Invalid');
    expect(messages(r)).toContain('State code');
  });
});
