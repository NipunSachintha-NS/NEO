"use client";

type Props = {
  title: string;
  buttonLabel: string;
  downloads: { url: string; name: string }[];
  onBack: () => void;
  onDelete: () => void;
};

const iconButton =
  "flex h-10 w-10 items-center justify-center transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40";

export default function MergeResult({ title, buttonLabel, downloads, onBack, onDelete }: Props) {
  return (
    <main className="flex min-h-[calc(100vh-3.5rem)] flex-col items-center bg-black px-4 pt-16">
      <h1 className="text-center text-4xl font-semibold text-white sm:text-5xl">
        {title}
      </h1>

      <div className="mt-24 flex flex-wrap items-center justify-center gap-5">
        <button
          type="button"
          aria-label="Back to files"
          onClick={onBack}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-black transition-opacity hover:opacity-80"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
        </button>

        <div className="flex flex-col gap-3">
          {downloads.map(({ url, name }) => (
            <a
              key={url}
              href={url}
              download={name}
              className="flex h-[90px] w-[390px] max-w-full items-center justify-center gap-4 rounded-3xl border border-[#d4e600] bg-gradient-to-r from-[#0da01a] via-[#6aa57a] to-[#1c1c1c] px-4 text-2xl text-white shadow-[0_3px_4px_rgba(212,230,0,0.35)] transition-opacity hover:opacity-90"
            >
              <svg viewBox="0 0 24 24" className="h-7 w-7 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3v12M6 10l6 6 6-6M5 21h14" />
              </svg>
              <span className="truncate">
                {downloads.length === 1 ? buttonLabel : `Download ${name}`}
              </span>
            </a>
          ))}
        </div>

        {/* Share / save options */}
        <div className="grid grid-cols-2 gap-x-5 gap-y-2">
          {/* TODO: wire up Drive, Dropbox and share link once the backend exists. */}
          <button type="button" aria-label="Save to Google Drive" title="Coming soon" disabled className={iconButton}>
            <svg viewBox="0 0 24 24" className="h-8 w-8" aria-hidden="true">
              <path d="M8 3h8l6 10.4h-8z" fill="#fbbc04" />
              <path d="M8 3 2 13.4 5 18.6l6-10.4z" fill="#0f9d58" />
              <path d="M5 18.6h14l3-5.2H8z" fill="#4285f4" />
            </svg>
          </button>
          <button type="button" aria-label="Copy share link" title="Coming soon" disabled className={`${iconButton} text-white`}>
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" />
              <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />
            </svg>
          </button>
          <button type="button" aria-label="Save to Dropbox" title="Coming soon" disabled className={`${iconButton} text-violet-500`}>
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
              <path d="m12 6-5 3.2L12 12.4l5-3.2zM7 9.2 2 6l5-3.2L12 6M17 9.2 22 6l-5-3.2L12 6M2 12.4l5-3.2 5 3.2-5 3.2zM12 12.4l5-3.2 5 3.2-5 3.2zM7 17l5-3.2 5 3.2-5 3.2z" />
            </svg>
          </button>
          <button type="button" aria-label="Delete merged file" onClick={onDelete} className={`${iconButton} text-white`}>
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
            </svg>
          </button>
        </div>
      </div>
    </main>
  );
}
