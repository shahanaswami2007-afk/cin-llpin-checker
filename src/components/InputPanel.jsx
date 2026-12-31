import { CircleAlert, Eraser, SearchCheck } from 'lucide-react';

const EXAMPLES = [
  'L17110MH1973PLC019786',
  'U22212UR2015PTC001847',
  'AAB-1234',
  'aab 1234',
  'U72900ZZ2016PTC281055',
  'AAB-12O4',
].join('\n');

export default function InputPanel({ text, error, onChange, onCheck, onClear }) {
  function handleSubmit(event) {
    event.preventDefault(); // stay on the page
    onCheck();
  }

  return (
    <form onSubmit={handleSubmit} className="border border-ink/15 bg-white p-4 sm:p-6">
      <label htmlFor="identifiers" className="font-serif text-2xl">
        CINs and LLPINs
      </label>
      <p id="input-help" className="mt-1 text-sm text-slate-600">
        Paste one identifier per line, up to 1,000. A CIN has 21 characters. An LLPIN looks like
        AAB-1234. Blank lines are skipped.
      </p>
      <textarea
        id="identifiers"
        value={text}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={error ? 'input-help input-error' : 'input-help'}
        aria-invalid={Boolean(error)}
        rows={8}
        spellCheck={false}
        autoCapitalize="characters"
        autoCorrect="off"
        placeholder={'L17110MH1973PLC019786\nAAB-1234'}
        className="mt-3 w-full resize-y border border-ink/30 bg-paper p-3 font-mono text-base focus:border-accent focus:ring-2 focus:ring-accent/40 focus:outline-none"
      />
      {error && (
        <p id="input-error" role="alert" className="mt-2 flex gap-2 text-sm font-medium text-bad">
          <CircleAlert aria-hidden="true" className="h-5 w-5 shrink-0" />
          {error}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="inline-flex items-center gap-2 min-h-11 cursor-pointer bg-accent px-5 py-2.5 font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <SearchCheck aria-hidden="true" className="h-5 w-5" />
          Check Identifiers
        </button>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-2 min-h-11 cursor-pointer border border-ink/30 px-4 py-2.5 font-medium hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Eraser aria-hidden="true" className="h-5 w-5" />
          Clear
        </button>
        <button
          type="button"
          onClick={() => onChange(EXAMPLES)}
          className="min-h-11 cursor-pointer px-1 text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
        >
          Load examples
        </button>
      </div>
    </form>
  );
}
