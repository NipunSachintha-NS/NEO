"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import { logout, type User } from "@/lib/auth";

type Tool = { label: string; href?: string };
type Group = { title: string; tools: Tool[] };

// Tools without an href are shown greyed out as "coming soon".
const TOOL_GROUPS: Group[] = [
  {
    title: "Organize PDF",
    tools: [
      { label: "Merge PDF", href: "/merge-pdf" },
      { label: "Split PDF", href: "/split-pdf" },
      { label: "Organize PDF", href: "/organize-pdf" },
      { label: "Scan PDF", href: "/scan-pdf" },
    ],
  },
  {
    title: "Optimize PDF",
    tools: [{ label: "Compress PDF", href: "/compress-pdf" }, { label: "Repair PDF", href: "/repair-pdf" }, { label: "OCR PDF", href: "/ocr-pdf" }],
  },
  {
    title: "Convert to PDF",
    tools: [
      { label: "JPG to PDF", href: "/jpg-to-pdf" },
      { label: "Word to PDF", href: "/word-to-pdf" },
      { label: "PowerPoint to PDF", href: "/powerpoint-to-pdf" },
      { label: "Excel to PDF", href: "/excel-to-pdf" },
    ],
  },
  {
    title: "Convert from PDF",
    tools: [
      { label: "PDF to JPG", href: "/pdf-to-jpg" },
      { label: "PDF to Word", href: "/pdf-to-word" },
      { label: "PDF to PowerPoint", href: "/pdf-to-powerpoint" },
      { label: "PDF to Excel", href: "/pdf-to-excel" },
    ],
  },
  {
    title: "Edit PDF",
    tools: [
      { label: "Rotate PDF", href: "/rotate-pdf" },
      { label: "Add page numbers", href: "/add-page-numbers" },
      { label: "Add watermark", href: "/add-watermark" },
      { label: "Crop PDF", href: "/crop-pdf" },
      { label: "Edit PDF", href: "/edit-pdf" },
    ],
  },
  {
    title: "PDF Security",
    tools: [{ label: "Unlock PDF", href: "/unlock-pdf" }, { label: "Protect PDF", href: "/protect-pdf" }, { label: "Redact PDF", href: "/redact-pdf" }],
  },
];

function ToolIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <rect x="2" y="2" width="12" height="12" rx="1.5" />
      <path d="M5 6h6M5 9h6M5 12h3" strokeLinecap="round" />
    </svg>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  // undefined until we know whether someone is logged in.
  const [user, setUser] = useState<User | null>();
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    apiFetch<User>("/auth/me").then(setUser, () => setUser(null));
  }, []);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!headerRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#0a0a0a]"
    >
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
            aria-expanded={open}
            aria-controls="pdf-tools-panel"
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-2 text-[11px] font-medium tracking-wide text-white"
          >
            PDF TOOLS
            <svg
              viewBox="0 0 24 24"
              className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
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
          {user && (
            <>
              <span className="max-w-32 truncate text-[11px] text-white" title={user.email}>
                {user.name}
              </span>
              <button
                type="button"
                onClick={() => logout().catch(() => alert("Could not log out. Please try again."))}
                className="rounded-full border border-brand px-7 py-0.5 text-[10px] font-medium tracking-wide text-white transition-colors hover:bg-brand hover:text-black"
              >
                LOGOUT
              </button>
            </>
          )}
          {user === null && (
            <>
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
            </>
          )}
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

      {/* Tool panel */}
      {open && (
        <div
          id="pdf-tools-panel"
          className="absolute left-0 top-full max-h-[calc(100vh-3.5rem)] w-full overflow-y-auto bg-[#c4c4c4] px-6 py-8 text-black shadow-xl lg:left-[6.3%] lg:w-[81.5%] lg:px-12"
        >
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
            {TOOL_GROUPS.map((group) => (
              <div key={group.title}>
                <h2 className="mb-6 text-[11px] font-medium uppercase tracking-wide text-neutral-600">
                  {group.title}
                </h2>
                <ul className="space-y-4">
                  {group.tools.map((tool) => (
                    <li key={tool.label}>
                      {tool.href ? (
                        <Link
                          href={tool.href}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wide transition-colors hover:text-brand"
                        >
                          <ToolIcon />
                          {tool.label}
                        </Link>
                      ) : (
                        <span
                          title="Coming soon"
                          className="flex cursor-not-allowed items-center gap-2 text-[11px] font-medium uppercase tracking-wide text-neutral-600"
                        >
                          <ToolIcon />
                          {tool.label}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
