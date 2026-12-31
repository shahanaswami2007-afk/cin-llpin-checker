import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, Download, Eraser, Pencil } from 'lucide-react';
import Disclaimer from './components/Disclaimer.jsx';
import EmptyState from './components/EmptyState.jsx';
import Header from './components/Header.jsx';
import InputPanel from './components/InputPanel.jsx';
import Inspector from './components/Inspector.jsx';
import ResultsList from './components/ResultsList.jsx';
import StatusBar from './components/StatusBar.jsx';
import { downloadCsv } from './lib/exportCsv.js';
import { groupByFinding } from './lib/findings.js';
import { processInput } from './lib/processInput.js';
import { useIsDesktop } from './useIsDesktop.js';

const toolButton =
  'inline-flex min-h-11 cursor-pointer items-center gap-2 border border-ink/30 bg-white px-4 font-medium hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

// Holds the screen's data. All checking is done by the functions in src/lib.
export default function App() {
  const [text, setText] = useState('');
  const [report, setReport] = useState(null); // what processInput returned
  const [checkedText, setCheckedText] = useState('');
  const [editing, setEditing] = useState(false);
  const [selectedLine, setSelectedLine] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false); // phones and tablets only
  const isDesktop = useIsDesktop();

  const resultsRef = useRef(null);
  const backRef = useRef(null);
  const itemButtons = useRef(new Map());
  const listScroll = useRef(0);
  const wasDetail = useRef(false);

  const hasResults = report !== null && report.rows.length > 0;
  const outOfDate = hasResults && text !== checkedText;
  const showInput = !hasResults || editing;
  const showDetail = hasResults && !isDesktop && detailOpen;

  const order = hasResults ? groupByFinding(report.rows).flatMap((g) => g.rows) : [];
  const position = Math.max(order.findIndex((row) => row.line === selectedLine), 0);
  const selected = order[position];

  // The phone's Back button should close the detail view, not leave the site.
  useEffect(() => {
    const onPop = (event) => setDetailOpen(Boolean(event.state?.detail));
    window.addEventListener('popstate', onPop);
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Entering detail: go to its top. Leaving: put the list back where it was.
  useLayoutEffect(() => {
    if (showDetail) {
      window.scrollTo(0, 0);
      backRef.current?.focus({ preventScroll: true });
    } else if (wasDetail.current && !isDesktop) {
      window.scrollTo(0, listScroll.current);
      itemButtons.current.get(selectedLine)?.focus({ preventScroll: true });
    }
    wasDetail.current = showDetail;
  }, [showDetail]); // eslint-disable-line react-hooks/exhaustive-deps

  // After a check, bring the results into view (helpful on phones).
  useEffect(() => {
    if (report?.rows.length) resultsRef.current?.scrollIntoView?.({ block: 'start' });
  }, [report]);

  const openRow = useCallback(
    (line) => {
      setSelectedLine(line);
      if (!isDesktop) {
        listScroll.current = window.scrollY;
        window.history.pushState({ detail: true }, '');
        setDetailOpen(true);
      }
    },
    [isDesktop],
  );

  function step(offset) {
    const row = order[position + offset];
    if (row) setSelectedLine(row.line);
  }

  function handleCheck() {
    const next = processInput(text);
    setReport(next);
    setCheckedText(text);
    setDetailOpen(false);
    setEditing(false);
    // Start on the first problem.
    setSelectedLine(groupByFinding(next.rows)[0]?.rows[0].line ?? null);
  }

  function handleClear() {
    setText('');
    setCheckedText('');
    setReport(null);
    setEditing(false);
    setDetailOpen(false);
  }

  const inspector = selected && (
    <Inspector
      row={selected}
      position={position}
      total={order.length}
      onPrevious={() => step(-1)}
      onNext={() => step(1)}
    />
  );

  if (showDetail) {
    return (
      <div className="min-h-screen">
        <div className="sticky top-0 z-10 border-b border-ink/15 bg-white px-4">
          <button
            ref={backRef}
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex min-h-12 cursor-pointer items-center gap-1 font-medium text-accent focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ChevronLeft aria-hidden="true" className="h-5 w-5" />
            Back to list
          </button>
        </div>
        <main className="mx-auto max-w-2xl space-y-4 p-4">
          {inspector}
          <Disclaimer />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <Disclaimer />
        {showInput && (
          <InputPanel
            text={text}
            error={report?.error}
            onChange={setText}
            onCheck={handleCheck}
            onClear={handleClear}
          />
        )}
        {hasResults ? (
          <section ref={resultsRef} aria-labelledby="results-heading" className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <p role="status" className="mr-auto text-sm text-slate-600">
                Checked {report.summary.total} identifiers.
              </p>
              {!editing && (
                <>
                  <button type="button" onClick={() => setEditing(true)} className={toolButton}>
                    <Pencil aria-hidden="true" className="h-4 w-4" />
                    Edit list
                  </button>
                  <button type="button" onClick={handleClear} className={toolButton}>
                    <Eraser aria-hidden="true" className="h-4 w-4" />
                    Clear
                  </button>
                </>
              )}
              <button type="button" onClick={() => downloadCsv(report.rows)} className={toolButton}>
                <Download aria-hidden="true" className="h-4 w-4" />
                Download CSV
              </button>
            </div>
            {outOfDate && (
              <p className="border-l-4 border-review bg-white p-3 text-sm">
                You changed the text. These results and the CSV are from your last check. Select
                Check Identifiers to update them.
              </p>
            )}
            <StatusBar summary={report.summary} />
            <div className="lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-6">
              <div className="lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
                <ResultsList
                  rows={report.rows}
                  selectedLine={selected.line}
                  isDesktop={isDesktop}
                  buttons={itemButtons}
                  onOpen={openRow}
                  onHighlight={setSelectedLine}
                />
              </div>
              {isDesktop && inspector}
            </div>
          </section>
        ) : (
          <EmptyState />
        )}
      </main>
    </div>
  );
}
