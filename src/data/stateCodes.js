// State / Registrar codes used in characters 7-8 of a CIN.
// This is NOT an official MCA list. `evidence` records how well each code is supported:
//   'manual'  - appears in a government manual's example
//   'listing' - seen in third-party company listings
//   'none'    - in our list, but we have not collected an example
const manual = (name) => ({ name, evidence: 'manual' });
const listing = (name) => ({ name, evidence: 'listing' });
const none = (name) => ({ name, evidence: 'none' });

export const STATE_CODES = {
  MH: manual('Maharashtra'),

  AN: listing('Andaman and Nicobar Islands'),
  AP: listing('Andhra Pradesh'),
  AR: listing('Arunachal Pradesh'),
  CT: listing('Chhattisgarh'),
  DD: listing('Daman and Diu'),
  DL: listing('Delhi'),
  DN: listing('Dadra and Nagar Haveli'),
  GA: listing('Goa'),
  HR: listing('Haryana'),
  JH: listing('Jharkhand'),
  KA: listing('Karnataka'),
  KL: listing('Kerala'),
  LH: listing('Ladakh'),
  MZ: listing('Mizoram'),
  OD: listing('Odisha'),
  OR: listing('Odisha'),
  TG: listing('Telangana'),
  TS: listing('Telangana'),
  TZ: listing('Tamil Nadu (RoC Coimbatore)'),
  UP: listing('Uttar Pradesh'),
  UR: listing('Uttarakhand'),
  UT: listing('Uttarakhand'),
  WB: listing('West Bengal'),
  PN: listing('Maharashtra (RoC Pune)'),
  // Registrar offices effective 16 February 2026
  DC: listing('Delhi (RoC Delhi-II)'),
  UW: listing('Uttar Pradesh (RoC Uttar Pradesh-II, Noida)'),
  MR: listing('Maharashtra (RoC Mumbai-II, Navi Mumbai)'),
  ME: listing('Maharashtra (RoC Nagpur)'),
  WR: listing('West Bengal (RoC Kolkata-II)'),

  AS: none('Assam'),
  BR: none('Bihar'),
  CH: none('Chandigarh'),
  GJ: none('Gujarat'),
  HP: none('Himachal Pradesh'),
  JK: none('Jammu and Kashmir'),
  LD: none('Lakshadweep'),
  ML: none('Meghalaya'),
  MN: none('Manipur'),
  MP: none('Madhya Pradesh'),
  NL: none('Nagaland'),
  PB: none('Punjab'),
  PY: none('Puducherry'),
  RJ: none('Rajasthan'),
  SK: none('Sikkim'),
  TN: none('Tamil Nadu'),
  TR: none('Tripura'),
};

// Common guesses that are not in our list, with the codes we do have.
export const STATE_HINTS = {
  UK: { name: 'Uttarakhand', codes: ['UR', 'UT'] },
  CG: { name: 'Chhattisgarh', codes: ['CT'] },
  LA: { name: 'Ladakh', codes: ['LH'] },
};
