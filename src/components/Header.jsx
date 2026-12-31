import Logo from './Logo.jsx';

export default function Header() {
  return (
    <header className="border-b border-ink/15 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3 text-accent">
          <Logo />
          <div>
            <p className="font-serif text-2xl leading-none text-ink">Decoder</p>
            <h1 className="mt-1 text-sm text-slate-600">CIN and LLPIN Checker</h1>
          </div>
        </div>
        <p className="text-sm text-slate-600">
          A FileSure-inspired internship project. Not an official FileSure or MCA website.
        </p>
      </div>
    </header>
  );
}
