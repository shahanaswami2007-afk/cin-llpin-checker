import { validateCin } from '../lib/validateCin.js';
import CinVisualiser from './CinVisualiser.jsx';

const SAMPLE = validateCin('L17110MH1973PLC019786');

export default function EmptyState() {
  return (
    <section className="border border-ink/15 bg-white p-4 sm:p-6">
      <h2 className="font-serif text-2xl">No results yet</h2>
      <p className="mt-1 mb-4 text-slate-600">
        A CIN has six parts. Select a part of this example to see what it means.
      </p>
      <CinVisualiser row={SAMPLE} />
      <p className="mt-4 text-sm text-slate-600">
        An LLPIN, such as AAB-1234, does not say the state, year or listing status.
      </p>
    </section>
  );
}
