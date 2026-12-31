# CIN & LLPIN Checker

A browser-based tool for validating and decoding Corporate Identification Numbers (CIN) and Limited Liability Partnership Identification Numbers (LLPIN).

The application helps users identify formatting issues, understand identifier structures, and view decoded information through a simple and interactive interface.

## Live Demo

https://cin-llpin-checker-mu.vercel.app

## GitHub Repository

https://github.com/shahanaswami2007-afk/cin-llpin-checker

## Features

- **Bulk Validation:** Validate multiple CINs and LLPINs by entering one identifier per line.
- **CIN Validation:** Check the structure, length, character positions, and format of CINs.
- **LLPIN Validation:** Validate LLPIN structure and identify formatting errors.
- **CIN Decoder:** Display listing status, state code, incorporation year, company type, and registration number.
- **Detailed Findings:** Show specific validation errors and warnings with character positions.
- **Duplicate Detection:** Identify duplicate identifiers in the input.
- **CSV Export:** Download validation results for further reference.
- **Responsive Interface:** Designed for desktop, tablet, and mobile screens.
- **Client-side Processing:** Input data is processed locally in the browser.

## Technology Stack

| Technology | Purpose |
|---|---|
| React.js | User interface |
| JavaScript | Application logic |
| Vite | Development and build tool |
| Tailwind CSS | Interface styling |
| Vitest | Automated testing |
| Git & GitHub | Version control |
| Vercel | Deployment |

## Understanding CIN Format

A Corporate Identification Number consists of 21 characters.

Example:

`L17110MH1973PLC019786`

| Position | Length | Description |
|---|---:|---|
| 1 | 1 | Listing status (L/U) |
| 2–6 | 5 | Industry code |
| 7–8 | 2 | State/Registrar code |
| 9–12 | 4 | Year of incorporation |
| 13–15 | 3 | Company type |
| 16–21 | 6 | Registration number |

The application checks the format and decodes the available segments.

## Understanding LLPIN Format

An LLPIN consists of three letters, a hyphen, and four digits.

Example:

`AAB-1234`

The application also handles certain formatting variations, such as a missing hyphen, by normalizing the input before validation.

Unlike CIN, LLPIN does not encode the state, incorporation year, or listing status.

## Validation Results

The application displays three main validation statuses:

- **Valid Format:** The identifier matches the implemented format rules.
- **Needs Review:** The structure is acceptable, but certain values require further verification.
- **Invalid:** The identifier contains structural or formatting errors.

The application also provides detailed findings to explain why an identifier received a particular status.

## Architecture

The application follows a component-based React architecture.

- `src/components/` – Reusable UI components.
- `src/data/` – State and company type reference data.
- `src/lib/` – Validation, classification, normalization, processing, and CSV export logic.
- `tests/` – Automated test cases covering application functionality.

Validation logic is kept separate from the user interface, making the application easier to maintain and test.

## Running Locally

### Prerequisites

- Node.js
- npm

### Installation

Clone the repository:

```bash
git clone https://github.com/shahanaswami2007-afk/cin-llpin-checker.git
```

Navigate to the project directory:

```bash
cd cin-llpin-checker
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal.

## Testing

Run the automated test suite:

```bash
npm test
```

Create a production build:

```bash
npm run build
```

The project has been tested with **325 automated test cases across 7 test files**.

## Important Limitations

This application performs format validation and decoding only.

- It does not connect to the Ministry of Corporate Affairs (MCA) database.
- It does not verify whether a company or LLP actually exists.
- It cannot confirm the current registration or operational status of an entity.
- Decoded information is based on the application's reference data and may require independent verification.

For official company or LLP information, users should consult the Ministry of Corporate Affairs.

## Future Improvements

- Integration with an official company information API, if available and authorized.
- Additional validation and reference data.
- Improved reporting and downloadable results.

## Author

**Shahana S**

B.Tech – Computer Science and Business Systems

Sri Eshwar College of Engineering