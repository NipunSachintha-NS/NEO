"use client";

import { useRef, useState, type ChangeEvent } from "react";
import MergeResult from "./MergeResult";

type PdfItem = { id: string; file: File };
type Output = { url: string; name: string };
type Line = { y: number; text: string; size: number };

class NoTextError extends Error {}

const isPdf = (f: File) =>
  f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");

/** Rebuild reading-order lines from pdf.js text fragments. */
function groupLines(
  items: { str: string; x: number; y: number; size: number }[],
): Line[] {
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: (typeof items)[] = [];
  for (const it of sorted) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row[0].y - it.y) <= Math.max(2, it.size * 0.3)) row.push(it);
    else rows.push([it]);
  }
  return rows
    .map((row) => {
      row.sort((a, b) => a.x - b.x);
      let text = "";
      let prevEnd = 0;
      for (const it of row) {
        if (text && it.x - prevEnd > it.size * 0.25 && !text.endsWith(" ")) text += " ";
        text += it.str;
        prevEnd = it.x + it.str.length * it.size * 0.5;
      }
      return {
        y: row[0].y,
        text: text.trim(),
        size: Math.max(...row.map((r) => r.size)),
      };
    })
    .filter((l) => l.text);
}

async function convertPdf(file: File): Promise<Blob> {
  // Heavy libraries are loaded on demand so they stay out of the initial bundle.
  const [pdfjs, { Document, Packer, Paragraph, TextRun }] = await Promise.all([
    import("pdfjs-dist"),
    import("docx"),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();

  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
    .promise;

  const paragraphs: InstanceType<typeof Paragraph>[] = [];
  let anyText = false;

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const fragments = content.items.flatMap((it) =>
      "str" in it && it.str.trim()
        ? [{
            str: it.str,
            x: it.transform[4],
            y: it.transform[5],
            size: it.height || Math.abs(it.transform[3]) || 12,
          }]
        : [],
    );
    const lines = groupLines(fragments);
    if (lines.length === 0) {
      // Keep page numbering intact even for pages with no extractable text.
      paragraphs.push(new Paragraph({ pageBreakBefore: p > 1, children: [] }));
      continue;
    }
    anyText = true;

    const sizes = lines.map((l) => l.size).sort((a, b) => a - b);
    const body = sizes[Math.floor(sizes.length / 2)];

    let current: { runs: string[]; size: number } | null = null;
    let firstOnPage = true;
    const flush = () => {
      if (!current) return;
      const heading = current.size > body * 1.15;
      paragraphs.push(
        new Paragraph({
          pageBreakBefore: p > 1 && firstOnPage,
          spacing: { after: 120 },
          children: [
            new TextRun({
              text: current.runs.join(" "),
              size: Math.round(current.size * 2),
              bold: heading,
            }),
          ],
        }),
      );
      firstOnPage = false;
      current = null;
    };

    let prev: Line | null = null;
    for (const line of lines) {
      const newPara =
        !prev ||
        prev.y - line.y > Math.max(prev.size, line.size) * 1.7 ||
        Math.abs(prev.size - line.size) > 1;
      if (newPara) flush();
      if (!current) current = { runs: [], size: line.size };
      current.runs.push(line.text);
      prev = line;
    }
    flush();
  }

  if (!anyText) throw new NoTextError();
  return Packer.toBlob(new Document({ sections: [{ children: paragraphs }] }));
}

export default function PdfToWord() {
  const [items, setItems] = useState<PdfItem[]>([]);
  const [outputs, setOutputs] = useState<Output[] | null>(null);
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleAdd(e: ChangeEvent<HTMLInputElement>) {
    const all = Array.from(e.target.files ?? []);
    const picked = all.filter(isPdf);
    setError(picked.length < all.length ? "Only PDF files are supported." : null);
    setItems((prev) => [
      ...prev,
      ...picked.map((file) => ({ id: crypto.randomUUID(), file })),
    ]);
    e.target.value = "";
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  function clearOutputs() {
    outputs?.forEach((o) => URL.revokeObjectURL(o.url));
    setOutputs(null);
  }

  function handleDelete() {
    clearOutputs();
    setItems([]);
  }

  async function handleConvert() {
    if (items.length === 0 || converting) return;
    setConverting(true);
    setError(null);
    const results: Output[] = [];
    try {
      for (const { file } of items) {
        const blob = await convertPdf(file);
        results.push({
          url: URL.createObjectURL(blob),
          name: file.name.replace(/\.pdf$/i, "") + ".docx",
        });
      }
      setOutputs(results);
    } catch (err) {
      results.forEach((o) => URL.revokeObjectURL(o.url));
      setError(
        err instanceof NoTextError
          ? "No selectable text found. Scanned PDFs need OCR, which isn't supported yet."
          : "Could not convert these files. Make sure none are encrypted or corrupted.",
      );
    } finally {
      setConverting(false);
    }
  }

  if (outputs) {
    return (
      <MergeResult
        title="Converted to Word!"
        buttonLabel="Download Word file"
        downloads={outputs}
        onBack={clearOutputs}
        onDelete={handleDelete}
      />
    );
  }

  return (
    <main className="flex min-h-[calc(100vh-3.5rem)] flex-col bg-black lg:flex-row">
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        onChange={handleAdd}
        className="hidden"
      />

      {/* Left: file workspace */}
      <section className="relative flex-1 p-6 sm:p-[60px]">
        {items.length === 0 ? (
          <div className="flex h-full min-h-80 flex-col items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-full border border-[#d4e600] bg-gradient-to-r from-[#0da01a] via-[#4f8f5a] to-[#1c1c1c] px-10 py-2.5 text-lg text-white shadow-[0_3px_4px_rgba(212,230,0,0.35)] transition-opacity hover:opacity-90"
            >
              Select PDF files
            </button>
            <p className="text-sm text-neutral-500">Choose PDFs to convert to Word</p>
          </div>
        ) : (
          <div className="flex items-start gap-6">
            <ul className="flex flex-1 flex-wrap justify-center gap-5 pt-8">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="relative flex h-[420px] w-[344px] max-w-full flex-col items-center justify-between rounded-2xl bg-neutral-500 px-4 pb-4 pt-24"
                >
                  <button
                    type="button"
                    aria-label={`Remove ${item.file.name}`}
                    onClick={() => removeItem(item.id)}
                    className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/80 text-black transition-opacity hover:opacity-80"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
                  <div className="h-56 w-44 bg-white shadow-md" aria-hidden="true" />
                  <span className="max-w-full truncate text-lg text-black" title={item.file.name}>
                    {item.file.name}
                  </span>
                </li>
              ))}
            </ul>

            <div className="relative pt-16">
              <button
                type="button"
                aria-label="Add more PDF files"
                onClick={() => inputRef.current?.click()}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-black transition-opacity hover:opacity-80"
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
              <span className="absolute -left-2 top-14 flex h-6 w-6 items-center justify-center rounded-full border border-neutral-400 bg-white">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-neutral-700 text-[10px] font-semibold text-white">
                  {items.length}
                </span>
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Right: tool panel */}
      <aside className="flex w-full flex-col border-l border-white/60 bg-neutral-500 lg:w-[404px]">
        <h1 className="border-b border-white/60 py-3 text-center text-4xl font-semibold text-white">
          PDF to Word
        </h1>

        <div className="mt-auto p-1.5 pt-10">
          {error && (
            <p role="alert" className="px-4 pb-3 text-sm text-red-300">
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={handleConvert}
            disabled={items.length === 0 || converting}
            className="flex w-full items-center justify-center gap-6 rounded-full border border-[#d4e600] bg-gradient-to-r from-[#0da01a] via-[#6aa57a] to-[#1c1c1c] py-6 text-2xl text-white shadow-[0_3px_4px_rgba(212,230,0,0.35)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {converting ? "Converting..." : "Convert to Word"}
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          </button>
        </div>
      </aside>
    </main>
  );
}
