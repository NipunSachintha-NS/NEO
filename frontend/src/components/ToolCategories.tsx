"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

type SubTool = { label: string; color: string; href?: string };

type Category = {
  title: string;
  description: string;
  icon: ReactNode;
  // When present, clicking the card expands it into a grid of these tools.
  tools?: SubTool[];
  // "grid" = four tiles per row; "pair" = two per row, centered (for short lists).
  toolsLayout?: "grid" | "pair";
};

// Tools without an href are shown greyed out as "coming soon".
const CONVERSION_TOOLS: SubTool[] = [
  { label: "JPG to PDF", color: "#f5c518", href: "/jpg-to-pdf" },
  { label: "Word to PDF", color: "#2b6cdf", href: "/word-to-pdf" },
  { label: "PowerPoint to PDF", color: "#e8553a", href: "/powerpoint-to-pdf" },
  { label: "Excel to PDF", color: "#1e9e4a", href: "/excel-to-pdf" },
  { label: "PDF to JPG", color: "#f5c518", href: "/pdf-to-jpg" },
  { label: "PDF to Word", color: "#2b6cdf", href: "/pdf-to-word" },
  { label: "PDF to PowerPoint", color: "#e8553a", href: "/pdf-to-powerpoint" },
  { label: "PDF to Excel", color: "#1e9e4a", href: "/pdf-to-excel" },
];

const MERGE_SPLIT_TOOLS: SubTool[] = [
  { label: "Merge PDF", color: "#e8553a", href: "/merge-pdf" },
  { label: "Split PDF", color: "#e8553a", href: "/split-pdf" },
  { label: "Organize PDF", color: "#e8553a", href: "/organize-pdf" },
];

const EDITING_TOOLS: SubTool[] = [
  { label: "Rotate PDF", color: "#c2468f", href: "/rotate-pdf" },
  { label: "Add Page Numbers", color: "#c2468f", href: "/add-page-numbers" },
  { label: "Crop PDF", color: "#c2468f", href: "/crop-pdf" },
  { label: "Edit PDF", color: "#c2468f", href: "/edit-pdf" },
];

const SECURITY_TOOLS: SubTool[] = [
  { label: "Protect PDF", color: "#3b82f6", href: "/protect-pdf" },
  { label: "Unlock PDF", color: "#3b82f6", href: "/unlock-pdf" },
  { label: "Add Watermark", color: "#3b82f6", href: "/add-watermark" },
  { label: "Redact PDF", color: "#3b82f6", href: "/redact-pdf" },
];

const OPTIMIZATION_TOOLS: SubTool[] = [
  { label: "Compress PDF", color: "#16a34a", href: "/compress-pdf" },
  { label: "Repair PDF", color: "#16a34a", href: "/repair-pdf" },
];

const SMART_TOOLS: SubTool[] = [
  { label: "OCR PDF", color: "#a855f7", href: "/ocr-pdf" },
  { label: "Scan to PDF", color: "#a855f7", href: "/scan-pdf" },
];

function ToolTileIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="3" fill={color} />
      <path d="M7.5 9h9M7.5 12.5h9M7.5 16h5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const CATEGORIES: Category[] = [
  {
    title: "PDF Conversion Tools",
    description:
      "Easily convert between Word, Excel, PowerPoint, JPG, and PDF formats with high accuracy",
    tools: CONVERSION_TOOLS,
    icon: (
      <Icon>
        <path d="M3 11V9a4 4 0 0 1 4-4h11" />
        <path d="m15 2 3 3-3 3" />
        <path d="M21 13v2a4 4 0 0 1-4 4H6" />
        <path d="m9 22-3-3 3-3" />
      </Icon>
    ),
  },
  {
    title: "PDF Editing Tools",
    description:
      "Edit text and images, highlight, annotate, and fill & sign directly within your PDFs",
    tools: EDITING_TOOLS,
    toolsLayout: "pair",
    icon: (
      <Icon>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </Icon>
    ),
  },
  {
    title: "PDF Merging & Splitting",
    description:
      "Merge multiple files, split PDFs by pages, and extract only the parts you need",
    tools: MERGE_SPLIT_TOOLS,
    toolsLayout: "pair",
    icon: (
      <Icon>
        <circle cx="6" cy="6" r="3" />
        <circle cx="6" cy="18" r="3" />
        <path d="M20 4 8.1 15.9" />
        <path d="M14.5 14.5 20 20" />
        <path d="M8.1 8.1 12 12" />
      </Icon>
    ),
  },
  {
    title: "PDF Security Tools",
    description:
      "Protect your PDFs with passwords, remove restrictions, add watermarks, and redact sensitive info",
    tools: SECURITY_TOOLS,
    toolsLayout: "pair",
    icon: (
      <Icon>
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </Icon>
    ),
  },
  {
    title: "PDF Optimization",
    description:
      "Compress files, flatten forms, and reduce PDF sizes without losing quality",
    tools: OPTIMIZATION_TOOLS,
    toolsLayout: "pair",
    icon: (
      <Icon>
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
        <path d="M14 3v5h5" />
        <circle cx="12" cy="14" r="2" />
      </Icon>
    ),
  },
  {
    title: "AI & Smart Tools",
    description:
      "Use OCR to extract text from scans, auto-translate, summarize, and smart-format documents",
    tools: SMART_TOOLS,
    toolsLayout: "pair",
    icon: (
      <Icon>
        <path d="M12 3a6 6 0 0 0-6 6c0 2 1 3.5 2 4.5V17a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-3.5c1-1 2-2.5 2-4.5a6 6 0 0 0-6-6Z" />
        <path d="M10 22h4" />
      </Icon>
    ),
  },
  {
    title: "Document Utilities",
    description:
      "Crop/resize images, switch formats, zip/unzip files, and convert DOC to TXT",
    icon: (
      <Icon>
        <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4Z" />
      </Icon>
    ),
  },
  {
    title: "Cloud & Sync",
    description:
      "Connect to Google Drive, Dropbox, or OneDrive to access and share files from anywhere",
    icon: (
      <Icon>
        <path d="M17.5 19a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.7 1.5A4 4 0 0 0 6.5 19Z" />
        <path d="m9 14 2 2 4-4" />
      </Icon>
    ),
  },
  {
    title: "Forms & Workflow",
    description:
      "Build e-sign forms, track approvals, and maintain audit trails for smooth workflows",
    icon: (
      <Icon>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M7 9h10M7 13h6M7 17h4" />
      </Icon>
    ),
  },
];

export default function ToolCategories() {
  const [openTitle, setOpenTitle] = useState<string | null>(null);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!openTitle) return;
    function onPointerDown(e: PointerEvent) {
      if (!sectionRef.current?.contains(e.target as Node)) setOpenTitle(null);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenTitle(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openTitle]);

  return (
    <section
      ref={sectionRef}
      className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-8"
    >
      <ul className="grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((c) => {
          const expanded = openTitle === c.title;
          const cardClass =
            "flex h-44 w-full flex-col items-center rounded-lg border border-brand/70 bg-[#0a0a0a] px-6 py-5 text-center shadow-[0_2px_0_0_#c8e600] transition-transform hover:-translate-y-1";
          const content = (
            <>
              <h2 className="text-xs font-semibold text-white">{c.title}</h2>
              <div className="mt-4 text-white">{c.icon}</div>
              <p className="mt-4 text-[10px] leading-4 text-white/80">
                {c.description}
              </p>
            </>
          );

          return (
            <li key={c.title} className="relative">
              {c.tools ? (
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpenTitle(expanded ? null : c.title)}
                  className={cardClass}
                >
                  {content}
                </button>
              ) : (
                <div className={cardClass}>{content}</div>
              )}

              {c.tools && expanded && (
                <div className="absolute inset-x-[-12%] bottom-0 z-20 rounded-lg border border-brand/70 bg-[#3a3a3a] px-5 pb-6 pt-5 text-center shadow-[0_2px_0_0_#c8e600]">
                  <h2 className="text-xs font-semibold text-white">{c.title}</h2>
                  <ul
                    className={
                      c.toolsLayout === "pair"
                        ? "mx-auto mt-8 flex max-w-[11rem] flex-wrap justify-center gap-3"
                        : "mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4"
                    }
                  >
                    {c.tools.map((t) => {
                      const tile =
                        "flex h-16 w-full flex-col items-center justify-center gap-1.5 rounded-md bg-[#1c1c1c] px-1 text-[8px] font-semibold text-white";
                      return (
                        <li key={t.label} className={c.toolsLayout === "pair" ? "w-20" : undefined}>
                          {t.href ? (
                            <Link
                              href={t.href}
                              className={`${tile} transition-colors hover:bg-black`}
                            >
                              <ToolTileIcon color={t.color} />
                              {t.label}
                            </Link>
                          ) : (
                            <span
                              title="Coming soon"
                              className={`${tile} cursor-not-allowed opacity-60`}
                            >
                              <ToolTileIcon color={t.color} />
                              {t.label}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
