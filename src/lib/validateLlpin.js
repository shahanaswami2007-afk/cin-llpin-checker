import { normalize } from './normalize.js';
import { STATUS } from './validateCin.js';

// Same hidden characters as the CIN validator checks for.
const HIDDEN_CHARACTERS = /[\u200B-\u200D\u2060\uFEFF]/;
// Look-alike dashes often produced by Word, email or phones.
const UNICODE_DASHES = /[\u2010-\u2015\u2212]/g;
// 3 letters, optional spaces, at most one hyphen, optional spaces, 4 digits.
const LLPIN_SHAPE = /^([A-Z]{3})\s*-?\s*([0-9]{4})$/;

// Works out which part of a rejected LLPIN is wrong.
function explain(text) {
  const unwanted = [...new Set(text.match(/[^A-Z0-9\s-]/g))];
  if (unwanted.length) {
    const list = unwanted.map((c) => `\`${c}\``).join(', ');
    return [`${list} is not allowed. Use 3 letters, a hyphen and 4 digits, like AAB-1234.`];
  }

  const hyphens = text.split('-').length - 1;
  if (hyphens > 1) return [`Found ${hyphens} hyphens. An LLPIN has only one.`];

  // Split at the hyphen, or at the first digit if there is no hyphen.
  let first;
  let second;
  if (hyphens === 1) {
    [first, second] = text.split('-').map((part) => part.trim());
  } else {
    const at = text.search(/[0-9]/);
    first = (at === -1 ? text : text.slice(0, at)).trim();
    second = at === -1 ? '' : text.slice(at).trim();
  }

  const errors = [];
  if (/\s/.test(first)) {
    errors.push(`First part: \`${first}\` has a space between the letters.`);
  } else if (!/^[A-Z]{3}$/.test(first)) {
    const help = /[0-9]/.test(first) ? ' Check for 0 typed instead of O.' : '';
    errors.push(`First part: \`${first || '(empty)'}\` must be exactly 3 letters.${help}`);
  }
  if (/\s/.test(second)) {
    errors.push(`Second part: \`${second}\` has a space between the digits.`);
  } else if (!/^[0-9]{4}$/.test(second)) {
    const help = second.includes('O') ? ' Check for O typed instead of 0.' : '';
    errors.push(`Second part: \`${second || '(empty)'}\` must be exactly 4 digits.${help}`);
  }
  return errors;
}

export function validateLlpin(input) {
  let normalized = normalize(input);
  const errors = [];
  const notes = [];
  let details = {};
  const result = () => ({
    type: 'LLPIN',
    input,
    normalized,
    status: errors.length ? STATUS.INVALID : STATUS.VALID,
    errors,
    warnings: [],
    notes,
    details,
  });

  // Check the original input, because trim() silently removes \uFEFF.
  if (HIDDEN_CHARACTERS.test(input)) {
    errors.push('Contains a hidden character, often picked up when copying. Retype the number.');
    return result();
  }
  if (normalized === '') {
    errors.push('Nothing was entered.');
    return result();
  }

  const dashed = normalized.replace(UNICODE_DASHES, '-');
  const match = dashed.match(LLPIN_SHAPE);
  if (!match) {
    errors.push(...explain(dashed));
    return result();
  }

  // Tell the user about every change we made to what they typed.
  if (dashed !== normalized) notes.push('Changed a long or special dash to a hyphen.');
  if (!dashed.includes('-')) {
    notes.push(/\s/.test(dashed) ? 'Replaced the space with a hyphen.' : 'Added the missing hyphen.');
  } else if (/\s/.test(dashed)) {
    notes.push('Removed spaces around the hyphen.');
  }

  normalized = `${match[1]}-${match[2]}`;
  details = {
    listing: 'Not applicable',
    state: 'Not encoded in LLPIN',
    year: 'Not encoded in LLPIN',
    companyType: 'LLP',
  };
  return result();
}
