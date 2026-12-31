// Shows the `quoted` parts of a validator message in a monospace font.
export default function Message({ text }) {
  return text.split('`').map((part, i) =>
    i % 2 ? (
      <code key={i} className="bg-ink/5 px-1 font-mono break-all">
        {part}
      </code>
    ) : (
      part
    ),
  );
}
