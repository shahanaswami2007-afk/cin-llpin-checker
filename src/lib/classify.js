import { normalize } from './normalize.js';

// What each of the 21 positions of a CIN normally holds.
const CIN_PATTERN = [
  /[LU]/, // listing
  ...Array(5).fill(/[0-9]/), // industry code
  ...Array(2).fill(/[A-Z]/), // state
  ...Array(4).fill(/[0-9]/), // year
  ...Array(3).fill(/[A-Z]/), // company type
  ...Array(6).fill(/[0-9]/), // registration number
];
// At least this many positions must fit. 21 digits fit only 15, and ordinary
// words fit far fewer, so unrelated text stays unrecognised.
const MIN_MATCHING_POSITIONS = 16;

// A line of exactly 21 characters, with no spaces or hidden characters, that
// mostly follows the CIN pattern even though some positions are wrong.
function looksLikeDamagedCin(input) {
  const text = normalize(input);
  if (/[\u200B-\u200D\u2060\uFEFF]/.test(input) || /\s/.test(text)) return false;
  if (text.length !== CIN_PATTERN.length) return false;
  const matching = CIN_PATTERN.filter((expected, i) => expected.test(text[i])).length;
  return matching >= MIN_MATCHING_POSITIONS;
}

// Decides which validator should look at a line. It never decides validity.
// Returns 'CIN', 'LLPIN' or 'UNRECOGNISED'.
export function classify(input) {
  // Ignore everything except letters and digits, so that a wrong separator
  // (AAB_1234) still reaches the right validator, which can explain it.
  const core = normalize(input).replace(/[^A-Z0-9]/g, '');

  // Order matters: the first matching rule wins.
  if (/^[A-Z]{3}[0-9]{4}$/.test(core)) return 'LLPIN';
  if (/^[LU][0-9]/.test(core) || /[A-Z]{2}[0-9]{4}[A-Z]{3}/.test(core)) return 'CIN';
  if (looksLikeDamagedCin(input)) return 'CIN';
  if (core.length <= 10 && /^[A-Z]{2,4}[0-9]/.test(core)) return 'LLPIN';
  return 'UNRECOGNISED';
}
