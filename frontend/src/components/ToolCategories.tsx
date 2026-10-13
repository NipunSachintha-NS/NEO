import type { ReactNode } from "react";

type Category = {
  title: string;
  description: string;
  icon: ReactNode;
};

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
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-8">
      <ul className="grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((c) => (
          <li
            key={c.title}
            className="flex h-44 flex-col items-center rounded-lg border border-brand/70 bg-[#0a0a0a] px-6 py-5 text-center shadow-[0_2px_0_0_#c8e600] transition-transform hover:-translate-y-1"
          >
            <h2 className="text-xs font-semibold text-white">{c.title}</h2>
            <div className="mt-4 text-white">{c.icon}</div>
            <p className="mt-4 text-[10px] leading-4 text-white/80">
              {c.description}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
