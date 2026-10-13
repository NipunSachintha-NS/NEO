import Link from "next/link";

const COLUMNS = [
  {
    heading: "NEOCONVERT",
    links: ["Home", "Pricing", "Security", "Tools", "FAQ"],
  },
  {
    heading: "PRODUCT",
    links: ["NeoConvert Desktop", "NeoConvert Mobile", "Developers", "Features", "neoconvertimg.com"],
  },
  {
    heading: "SOLUTIONS",
    links: ["Business", "Education"],
  },
  {
    heading: "COMPANY",
    links: ["Our Story", "Blog", "Press", "Legal & Privacy", "Contact"],
  },
];

const SOCIALS = [
  { name: "Facebook", color: "#1877f2", letter: "f" },
  { name: "LinkedIn", color: "#0a66c2", letter: "in" },
  { name: "Instagram", color: "#e1306c", letter: "ig" },
  { name: "TikTok", color: "#ffffff", letter: "tt" },
];

function StoreBadge({ small, name, children }: { small: string; name: string; children: React.ReactNode }) {
  return (
    <Link
      href="#"
      className="flex h-11 w-40 items-center gap-2.5 rounded-md bg-white px-3 text-black"
    >
      {children}
      <span className="flex flex-col leading-none">
        <span className="text-[8px] uppercase">{small}</span>
        <span className="mt-0.5 text-base font-semibold">{name}</span>
      </span>
    </Link>
  );
}

export default function Footer() {
  return (
    <footer className="mt-16 w-full bg-black text-white">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-10 px-4 py-14 sm:px-8 md:grid-cols-5">
        {COLUMNS.map((col) => (
          <nav key={col.heading} aria-label={col.heading}>
            <h3
              className={`text-[10px] font-semibold tracking-wide ${
                col.heading === "NEOCONVERT" ? "text-brand" : "text-white/70"
              }`}
            >
              {col.heading}
            </h3>
            <ul className="mt-5 space-y-3">
              {col.links.map((label) => (
                <li key={label}>
                  <Link href="#" className="text-[10px] text-white/90 hover:text-brand">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div className="col-span-2 flex flex-col gap-5 md:col-span-1 md:items-end">
          <StoreBadge small="Get it on" name="Google Play">
            <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
              <path d="M3 2.5v19L13 12 3 2.5Z" fill="#00c3ff" />
              <path d="M3 2.5 16 9.5 13 12 3 2.5Z" fill="#00e676" />
              <path d="m3 21.5 13-7-3-2.5-10 9.5Z" fill="#ff3d3d" />
              <path d="m16 9.5 4 2.5-4 2.5L13 12l3-2.5Z" fill="#ffc400" />
            </svg>
          </StoreBadge>
          <StoreBadge small="Download on the" name="App Store">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
              <path d="M16.4 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.8-.9-3-.8c-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.8 3-.8s1.8.8 3 .7c1.3 0 2.1-1.1 2.8-2.2.9-1.3 1.3-2.5 1.3-2.6-.1 0-2.5-1-2.5-3.7ZM14.2 5.6c.6-.8 1.1-1.8.9-2.9-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.5 2.8-1.3Z" />
            </svg>
          </StoreBadge>
        </div>
      </div>

      <div className="border-t border-white/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-[10px] sm:px-8 md:flex-row">
          <button type="button" className="flex items-center gap-2 text-white">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" />
            </svg>
            English
            <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          <div className="flex items-center gap-6">
            <p className="font-medium">NeoConvert 2025 - Your PDF Editor</p>
            <ul className="flex items-center gap-2">
              {SOCIALS.map((s) => (
                <li key={s.name}>
                  <Link
                    href="#"
                    aria-label={s.name}
                    style={{ backgroundColor: s.color }}
                    className="flex h-4 w-4 items-center justify-center rounded-sm text-[7px] font-bold text-black"
                  >
                    {s.letter}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
