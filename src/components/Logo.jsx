// Six bars sized like the six parts of a CIN: 1, 5, 2, 4, 3 and 6 characters.
export default function Logo() {
  return (
    <span aria-hidden="true" className="flex h-5 w-16 shrink-0 gap-0.5">
      {[1, 5, 2, 4, 3, 6].map((size) => (
        <span key={size} className="bg-current" style={{ flexGrow: size, flexBasis: 0 }} />
      ))}
    </span>
  );
}
