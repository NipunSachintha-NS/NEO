"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { PDFDocument } from "pdf-lib";
import MergeResult from "./MergeResult";

type PdfItem = { id: string; file: File };

export default function MergePdf() {
  const [items, setItems] = useState<PdfItem[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [merging, setMerging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleAdd(e: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []).filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"),
    );
    setItems((prev) => [
      ...prev,
      ...picked.map((file) => ({ id: crypto.randomUUID(), file })),
    ]);
    e.target.value = "";
  }

  function sortAZ() {
    setItems((prev) =>
      [...prev].sort((a, b) => a.file.name.localeCompare(b.file.name)),
    );
  }

  function moveItem(from: number, to: number) {
    if (from === to) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }

  function clearResult() {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setResultUrl(null);
  }

  function handleDelete() {
    clearResult();
    setItems([]);
  }

  async function handleMerge() {
    if (items.length < 2 || merging) return;
    setMerging(true);
    setError(null);
    try {
      const merged = await PDFDocument.create();
      for (const { file } of items) {
        const src = await PDFDocument.load(await file.arrayBuffer());
        const pages = await merged.copyPages(src, src.getPageIndices());
        pages.forEach((page) => merged.addPage(page));
      }
      const bytes = await merged.save();
      setResultUrl(
        URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" })),
      );
    } catch {
      setError("Could not merge these files. Make sure none are encrypted or corrupted.");
    } finally {
      setMerging(false);
    }
  }

  if (resultUrl) {
    return (
      <MergeResult
        title="PDFs have been merged!"
        buttonLabel="Download merged PDF"
        downloads={[{ url: resultUrl, name: "merged.pdf" }]}
        onBack={clearResult}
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
            <p className="text-sm text-neutral-500">Choose two or more PDFs to merge</p>
          </div>
        ) : (
          <div className="flex items-start gap-6">
            <ul className="flex flex-1 flex-wrap gap-5 pt-[calc(2rem)]">
              {items.map((item, i) => (
                <li
                  key={item.id}
                  draggable
                  onDragStart={() => setDragIndex(i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null) moveItem(dragIndex, i);
                    setDragIndex(null);
                  }}
                  onDragEnd={() => setDragIndex(null)}
                  className={`flex h-[420px] w-[344px] max-w-full cursor-grab flex-col items-center justify-between rounded-2xl bg-neutral-500 px-4 pb-4 pt-24 active:cursor-grabbing ${
                    dragIndex === i ? "opacity-50" : ""
                  }`}
                >
                  <div className="h-56 w-44 bg-white shadow-md" aria-hidden="true" />
                  <span className="max-w-full truncate text-lg text-black" title={item.file.name}>
                    {item.file.name}
                  </span>
                </li>
              ))}
            </ul>

            {/* Floating actions */}
            <div className="flex flex-col items-center gap-5 pt-16">
              <div className="relative">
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
                <span className="absolute -left-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-neutral-400 bg-white text-[10px] font-semibold text-black">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-neutral-700 text-white">
                    {items.length}
                  </span>
                </span>
              </div>

              <button
                type="button"
                aria-label="Sort files A to Z"
                onClick={sortAZ}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-black transition-opacity hover:opacity-80"
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M7 4v16M3 16l4 4 4-4" />
                  <path d="M15 4h4l-4 6h4M15 20v-3.5a2 2 0 0 1 4 0V20M15 18h4" strokeWidth="1.6" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Right: tool panel */}
      <aside className="flex w-full flex-col border-l border-white/60 bg-neutral-500 lg:w-[404px]">
        <h1 className="border-b border-white/60 py-3 text-center text-4xl font-semibold text-white">
          Merge PDF
        </h1>
        <p className="px-6 pt-8 text-lg leading-8 text-white">
          To change the order of your PDFs, drag and drop the files as you want.
        </p>

        <div className="mt-auto p-1.5 pt-10">
          {error && (
            <p role="alert" className="px-4 pb-3 text-sm text-red-300">
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={handleMerge}
            disabled={items.length < 2 || merging}
            className="flex w-full items-center justify-center gap-6 rounded-full border border-[#d4e600] bg-gradient-to-r from-[#0da01a] via-[#6aa57a] to-[#1c1c1c] py-6 text-2xl text-white shadow-[0_3px_4px_rgba(212,230,0,0.35)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {merging ? "Merging..." : "Merge PDF"}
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
