import Link from "next/link";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#0a0a0a]">
      <nav className="mx-auto flex h-14 w-full items-center justify-between px-4 sm:px-8">
        {/* Left: logo + tools menu */}
        <div className="flex items-center gap-4">
          <Link
            href="/"
            aria-label="NeoConvert home"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-brand bg-black"
          >
            <span className="h-4 w-4 rounded-full border-[3px] border-brand" />
          </Link>

          <button
            type="button"
            className="flex items-center gap-2 text-[11px] font-medium tracking-wide text-white"
          >
            PDF TOOLS
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>

        {/* Right: auth buttons + apps icon */}
        <div className="flex items-center gap-3 sm:gap-4">
          <Link
            href="/login"
            className="rounded-full border border-brand px-7 py-0.5 text-[10px] font-medium tracking-wide text-white transition-colors hover:bg-brand hover:text-black"
          >
            LOGIN
          </Link>
          <Link
            href="/signup"
            className="rounded-full border border-brand px-7 py-0.5 text-[10px] font-medium tracking-wide text-white transition-colors hover:bg-brand hover:text-black"
          >
            SIGN UP
          </Link>
          <button
            type="button"
            aria-label="Apps"
            className="text-brand transition-opacity hover:opacity-80"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
            </svg>
          </button>
        </div>
      </nav>
    </header>
  );
}
