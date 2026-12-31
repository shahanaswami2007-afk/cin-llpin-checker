// Company type codes used in characters 13-15 of a CIN.
// `evidence`: 'manual'  - described in a government statistics manual (MoSPI ASI)
//             'listing' - example seen elsewhere, not in that manual
// `isPrivate` is used only to add a note when such a code appears with listing 'L'.
export const COMPANY_TYPES = {
  PLC: { name: 'Public Limited Company', evidence: 'manual' },
  PTC: { name: 'Private Limited Company', evidence: 'manual', isPrivate: true },
  GOI: { name: 'Government Company (Central / Union)', evidence: 'manual' },
  SGC: { name: 'Government Company (State)', evidence: 'manual' },
  // Some websites read FLC as "Financial Lease Company". We follow the manual.
  FLC: { name: 'Public Limited Foreign Company (incorporated in India)', evidence: 'manual' },
  FTC: { name: 'Private Limited Subsidiary of a Foreign Company', evidence: 'manual', isPrivate: true },
  GAP: { name: 'Guarantee and Association Company (Public)', evidence: 'manual' },
  GAT: { name: 'Guarantee and Association Company (Private)', evidence: 'manual', isPrivate: true },
  ULL: { name: 'Unlimited Liability Company (Public)', evidence: 'manual' },
  ULT: { name: 'Unlimited Liability Company (Private)', evidence: 'manual', isPrivate: true },
  NPL: { name: 'Section 8 / Section 25 Not-for-profit Company', evidence: 'manual' },
  OPC: { name: 'One Person Company', evidence: 'listing', isPrivate: true },
  PLN: { name: 'Nidhi Company (Public)', evidence: 'listing' },
};
