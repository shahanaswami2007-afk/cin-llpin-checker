import { STATE_CODES, STATE_HINTS } from '../data/stateCodes.js';
import { COMPANY_TYPES } from '../data/companyTypes.js';
import { normalize } from './normalize.js';

export const STATUS = {
  VALID: 'Valid Format',
  REVIEW: 'Needs Review',
  INVALID: 'Invalid',
};

const CIN_LENGTH = 21;
const EARLIEST_EXPECTED_YEAR = 1850; // our own warning threshold, not an official rule

// Errors beat warnings; no issues at all means the format is fine.
function statusFrom(errors, warnings) {
  if (errors.length) return STATUS.INVALID;
  if (warnings.length) return STATUS.REVIEW;
  return STATUS.VALID;
}

// `currentYear` can be passed in so tests do not depend on today's date.
export function validateCin(input, currentYear = new Date().getFullYear()) {
  const cin = normalize(input);
  const errors = [];
  const warnings = [];
  const notes = [];
  const details = {};
  const result = () => ({
    type: 'CIN',
    input,
    normalized: cin,
    status: statusFrom(errors, warnings),
    errors,
    warnings,
    notes,
    details,
  });

  // Problems that shift every position: report them and stop, because decoding
  // the parts would produce misleading values.
  // Check the original input: trim() silently removes \uFEFF from the ends.
  if (/[\u200B-\u200D\u2060\uFEFF]/.test(input)) {
    errors.push('Contains a hidden character, often picked up when copying. Retype the number.');
    return result();
  }
  if (cin === '') {
    errors.push('Nothing was entered.');
    return result();
  }
  if (/\s/.test(cin)) {
    errors.push('Contains a space inside the number. Remove it and check again.');
    return result();
  }
  if (cin.length !== CIN_LENGTH) {
    errors.push(`Length: found ${cin.length} characters, a CIN needs ${CIN_LENGTH}.`);
    return result();
  }

  const listing = cin.slice(0, 1);
  const industry = cin.slice(1, 6);
  const state = cin.slice(6, 8);
  const year = cin.slice(8, 12);
  const companyType = cin.slice(12, 15);
  const registration = cin.slice(15, 21);

  // Character 1: listing status
  if (listing === 'L') details.listing = 'Listed';
  else if (listing === 'U') details.listing = 'Unlisted';
  else errors.push(`Listing status (character 1): found \`${listing}\`, expected L or U.`);

  // Characters 2-6: industry code (only the shape is checked)
  if (/^[0-9]{5}$/.test(industry)) details.industryCode = industry;
  else errors.push(`Industry code (characters 2–6): \`${industry}\` must be 5 digits.`);

  // Characters 7-8: state
  if (!/^[A-Z]{2}$/.test(state)) {
    errors.push(`State code (characters 7–8): \`${state}\` must be 2 letters.`);
  } else if (Object.hasOwn(STATE_CODES, state)) {
    details.state = STATE_CODES[state].name;
  } else {
    const hint = STATE_HINTS[state];
    const help = hint
      ? ` For ${hint.name}, our list has ${hint.codes.map((c) => `\`${c}\``).join(' and ')}.`
      : '';
    warnings.push(
      `State code (characters 7–8): \`${state}\` is not in this app's list.${help} Check this CIN on MCA.`,
    );
  }

  // Characters 9-12: year of incorporation
  if (!/^[0-9]{4}$/.test(year)) {
    const help = year.includes('O') ? ' Check for O typed instead of 0.' : '';
    errors.push(`Year (characters 9–12): \`${year}\` must be 4 digits.${help}`);
  } else if (Number(year) > currentYear) {
    errors.push(`Year (characters 9–12): \`${year}\` is in the future.`);
  } else {
    details.year = year;
    if (Number(year) < EARLIEST_EXPECTED_YEAR) {
      warnings.push(
        `Year (characters 9–12): \`${year}\` is unusually early. Check this CIN on MCA.`,
      );
    }
  }

  // Characters 13-15: company type
  if (!/^[A-Z]{3}$/.test(companyType)) {
    errors.push(`Company type (characters 13–15): \`${companyType}\` must be 3 letters.`);
  } else if (Object.hasOwn(COMPANY_TYPES, companyType)) {
    details.companyType = COMPANY_TYPES[companyType].name;
    if (listing === 'L' && COMPANY_TYPES[companyType].isPrivate) {
      notes.push(
        `Starts with L (listed) but \`${companyType}\` is a private company type. Worth checking on MCA.`,
      );
    }
  } else {
    warnings.push(
      `Company type (characters 13–15): \`${companyType}\` is not in this app's list. Check this CIN on MCA.`,
    );
  }

  // Characters 16-21: registration number
  if (!/^[0-9]{6}$/.test(registration)) {
    errors.push(`Registration number (characters 16–21): \`${registration}\` must be 6 digits.`);
  } else {
    details.registrationNumber = registration;
    if (registration === '000000') {
      warnings.push(
        'Registration number (characters 16–21): `000000` is unusual. Check this CIN on MCA.',
      );
    }
  }

  return result();
}
