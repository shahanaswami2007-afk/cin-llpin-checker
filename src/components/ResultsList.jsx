import { memo } from 'react';
import { groupByFinding } from '../lib/findings.js';
import Message from './Message.jsx';
import SegmentMark from './SegmentMark.jsx';
import { STATUS_STYLE } from './StatusBadge.jsx';

// `buttons` is a shared map (line number -> button) used to move focus.
function ResultsList({ rows, selectedLine, isDesktop, buttons, onOpen, onHighlight }) {
  const groups = groupByFinding(rows);
  const order = groups.flatMap((group) => group.rows);
  // Only one item is in the Tab order; arrow keys move between items.
  const tabLine = selectedLine ?? order[0]?.line;

  function handleKey(event, index) {
    const target = {
      ArrowDown: index + 1,
      ArrowUp: index - 1,
      Home: 0,
      End: order.length - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const row = order[Math.min(Math.max(target, 0), order.length - 1)];
    buttons.current.get(row.line)?.focus();
    // On a wide screen the inspector follows. On a phone, a tap or Enter opens it.
    if (isDesktop) onHighlight(row.line);
  }

  return (
    <nav aria-label="Checked identifiers">
      {groups.map((group) => {
        const { Icon, text } = STATUS_STYLE[group.status];
        return (
          <section key={group.status} className="mb-5">
            <h3 className={`mb-1 flex items-center gap-2 border-b border-ink/20 pb-1.5 text-sm font-semibold ${text}`}>
              <Icon aria-hidden="true" className="h-4 w-4" />
              {group.status} ({group.rows.length})
            </h3>
            <ul>
              {group.rows.map((row) => {
                const index = order.indexOf(row);
                const current = isDesktop && row.line === selectedLine;
                const problem = row.errors[0] ?? row.warnings[0];
                return (
                  <li key={row.line} className="border-b border-ink/10">
                    <button
                      type="button"
                      ref={(el) => (el ? buttons.current.set(row.line, el) : buttons.current.delete(row.line))}
                      tabIndex={row.line === tabLine ? 0 : -1}
                      aria-current={current ? 'true' : undefined}
                      onClick={() => onOpen(row.line)}
                      onKeyDown={(event) => handleKey(event, index)}
                      className={`w-full cursor-pointer border-l-4 px-3 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${current ? 'border-accent bg-accent text-white' : 'border-transparent hover:bg-ink/5 active:bg-ink/10'}`}
                    >
                      <span className={`flex items-center justify-between gap-3 text-xs ${current ? 'text-white' : 'text-slate-600'}`}>
                        <span>
                          Line {row.line}
                          {row.duplicateOf !== null && `, duplicate of line ${row.duplicateOf}`}
                          <span className="sr-only">, {row.status}</span>
                        </span>
                        <span className={current ? 'rounded-sm bg-white px-1 py-0.5' : ''}>
                          <SegmentMark row={row} />
                        </span>
                      </span>
                      <span className="mt-1 line-clamp-2 font-mono text-sm font-semibold break-all">
                        {row.normalized || row.input}
                      </span>
                      {problem && !isDesktop && (
                        <span className={`mt-1 line-clamp-2 text-sm ${text}`}>
                          <Message text={problem} />
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </nav>
  );
}

export default memo(ResultsList);
