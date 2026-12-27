"use client";

import { useRef, type ChangeEvent, type ReactNode } from "react";

// Building blocks for tool pages that work on one document at a time
// (the multi-file tools use FileConverter instead).

export const primaryButton =
  "rounded-full border border-[#d4e600] bg-gradient-to-r from-[#0da01a] via-[#4f8f5a] to-[#1c1c1c] px-10 py-2.5 text-lg text-white shadow-[0_3px_4px_rgba(212,230,0,0.35)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

export const panelButton =
  "rounded-lg bg-[#1c1c1c] px-3 py-2 text-sm text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-40";

export const field =
  "w-full rounded-md bg-white px-2.5 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-brand";

export function segmentClass(active: boolean) {
  return `rounded-md py-2 text-xs font-medium transition-colors ${
    active ? "bg-white text-black" : "bg-[#1c1c1c] text-white hover:bg-black"
  }`;
}

/** Full-page "choose a file" screen shown before a document is open. */
export function PickFileScreen({
  title,
  hint,
  selectLabel = "Select a PDF file",
  accept = "application/pdf,.pdf",
  multiple = false,
  loading,
  error,
  onFiles,
  children,
}: {
  title: string;
  hint: string;
  selectLabel?: string;
  accept?: string;
  multiple?: boolean;
  loading: boolean;
  error: string | null;
  onFiles: (files: File[]) => void;
  children?: ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);

  function picked(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length) onFiles(files);
  }

  return (
    <main className="flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center gap-4 bg-black px-4">
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={picked}
        className="hidden"
      />
      <h1 className="text-4xl font-semibold text-white">{title}</h1>
      <div className="flex flex-wrap justify-center gap-4">
        <button
          type="button"
          disabled={loading}
          onClick={() => input.current?.click()}
          className={primaryButton}
        >
          {loading ? "Opening..." : selectLabel}
        </button>
        {children}
      </div>
      <p className="text-center text-sm text-neutral-500">{hint}</p>
      {error && (
        <p role="alert" className="text-center text-sm text-red-300">
          {error}
        </p>
      )}
    </main>
  );
}

/** The grey right-hand panel with the tool's options and its main action button. */
export function ToolPanel({
  title,
  children,
  error,
  actionLabel,
  busyLabel,
  busy,
  disabled,
  onAction,
}: {
  title: string;
  children: ReactNode;
  error: string | null;
  actionLabel: string;
  busyLabel: string;
  busy: boolean;
  disabled?: boolean;
  onAction: () => void;
}) {
  return (
    <aside className="flex w-full flex-col border-l border-white/60 bg-neutral-500 lg:w-[404px]">
      <h1 className="border-b border-white/60 py-3 text-center text-4xl font-semibold text-white">
        {title}
      </h1>

      <div className="space-y-6 overflow-y-auto px-6 pt-6">{children}</div>

      <div className="mt-auto p-1.5 pt-10">
        {error && (
          <p role="alert" className="px-4 pb-3 text-sm text-red-300">
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={onAction}
          disabled={busy || disabled}
          className="flex w-full items-center justify-center gap-6 rounded-full border border-[#d4e600] bg-gradient-to-r from-[#0da01a] via-[#6aa57a] to-[#1c1c1c] py-6 text-2xl text-white shadow-[0_3px_4px_rgba(212,230,0,0.35)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? busyLabel : actionLabel}
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </button>
      </div>
    </aside>
  );
}

/** Small round icon button used on page thumbnails. */
export function ThumbButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-black shadow transition-opacity hover:opacity-80"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}
