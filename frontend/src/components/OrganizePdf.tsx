"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { loadPdf } from "@/lib/loadPdf";
import { baseName, isPdf, normAngle, pdfBlob } from "@/lib/pdfTools";
import MergeResult from "./MergeResult";
import PageThumb from "./PageThumb";
import { PickFileScreen, ThumbButton, ToolPanel, panelButton } from "./ToolShell";

type Pdf = Awaited<ReturnType<typeof loadPdf>>;
type Source = { file: File; pdf: Pdf };
type Page = {
  id: string;
  src: number; // index into sources
  index: number; // 0-based page index in its source
  w: number; // unrotated size, in points
  h: number;
  rotate: number; // the page's own rotation
  extra: number; // rotation added here
};
type Output = { url: string; name: string };

async function readPages(file: File, src: number): Promise<{ pdf: Pdf; pages: Page[] }> {
  const pdf = await loadPdf(file);
  const pages: Page[] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const vp = page.getViewport({ scale: 1, rotation: 0 });
    pages.push({ id: crypto.randomUUID(), src, index: n - 1, w: vp.width, h: vp.height, rotate: page.rotate, extra: 0 });
  }
  return { pdf, pages };
}

async function buildPdf(sources: Source[], pages: Page[]): Promise<Blob> {
  const { PDFDocument, degrees } = await import("pdf-lib");
  const out = await PDFDocument.create();

  // Copy each source's pages in one go so shared fonts and images are copied once.
  const copied = new Map<string, Awaited<ReturnType<typeof out.copyPages>>[number]>();
  for (let s = 0; s < sources.length; s++) {
    const wanted = pages.filter((p) => p.src === s);
    if (wanted.length === 0) continue;
    const doc = await PDFDocument.load(await sources[s].file.arrayBuffer());
    const result = await out.copyPages(doc, wanted.map((p) => p.index));
    wanted.forEach((p, i) => copied.set(p.id, result[i]));
  }

  for (const p of pages) {
    const page = out.addPage(copied.get(p.id)!);
    page.setRotation(degrees(normAngle(p.rotate + p.extra)));
  }
  return pdfBlob(await out.save());
}

export default function OrganizePdf() {
  const [sources, setSources] = useState<Source[]>([]);
  const [pages, setPages] = useState<Page[]>([]);
  const [original, setOriginal] = useState<Page[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<Output | null>(null);
  const addInput = useRef<HTMLInputElement>(null);

  async function addFiles(files: File[]) {
    const pdfs = files.filter(isPdf);
    if (pdfs.length < files.length) setError("Only PDF files are supported.");
    if (pdfs.length === 0) return;
    setLoading(true);
    try {
      const newSources: Source[] = [];
      const newPages: Page[] = [];
      for (const file of pdfs) {
        const { pdf, pages: read } = await readPages(file, sources.length + newSources.length);
        newSources.push({ file, pdf });
        newPages.push(...read);
      }
      setSources((prev) => [...prev, ...newSources]);
      setPages((prev) => [...prev, ...newPages]);
      setOriginal((prev) => [...prev, ...newPages]);
      if (pdfs.length === files.length) setError(null);
    } catch (err) {
      console.error("Could not open PDF:", err);
      setError("Could not open this PDF. Make sure it isn't encrypted or corrupted.");
    } finally {
      setLoading(false);
    }
  }

  function onAddInput(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length) void addFiles(files);
  }

  function move(from: number, to: number) {
    if (from === to) return;
    setPages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }

  function rotate(id: string, by: number) {
    setPages((prev) => prev.map((p) => (p.id === id ? { ...p, extra: normAngle(p.extra + by) } : p)));
  }

  async function save() {
    if (busy || pages.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await buildPdf(sources, pages);
      setOutput({ url: URL.createObjectURL(blob), name: baseName(sources[0].file.name) + "-organized.pdf" });
    } catch (err) {
      console.error("Could not save PDF:", err);
      setError("Could not save this PDF.");
    } finally {
      setBusy(false);
    }
  }

  function closeOutput() {
    if (output) URL.revokeObjectURL(output.url);
    setOutput(null);
  }

  if (output) {
    return (
      <MergeResult
        title="PDF has been organized!"
        buttonLabel="Download PDF"
        downloads={[output]}
        onBack={closeOutput}
        onDelete={() => {
          closeOutput();
          setSources([]);
          setPages([]);
          setOriginal([]);
        }}
      />
    );
  }

  if (sources.length === 0) {
    return (
      <PickFileScreen
        title="Organize PDF"
        hint="Reorder, rotate and delete pages, or combine pages from several PDFs"
        selectLabel="Select PDF files"
        multiple
        loading={loading}
        error={error}
        onFiles={addFiles}
      />
    );
  }

  const changed =
    sources.length > 1 ||
    pages.length !== original.length ||
    pages.some((p, i) => p.id !== original[i].id || p.extra !== 0);

  return (
    <main className="flex flex-col bg-black lg:h-[calc(100vh-3.5rem)] lg:flex-row">
      <input ref={addInput} type="file" accept="application/pdf,.pdf" multiple onChange={onAddInput} className="hidden" />

      <section className="flex-1 overflow-y-auto p-4 sm:p-8">
        {pages.length === 0 ? (
          <p className="pt-20 text-center text-neutral-500">All pages were deleted. Add a PDF or reset.</p>
        ) : (
          <ul className="flex flex-wrap justify-center gap-5">
            {pages.map((p, i) => (
              <li
                key={p.id}
                draggable
                onDragStart={() => setDragIndex(i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null) move(dragIndex, i);
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                className={`group flex h-[210px] w-[180px] cursor-grab flex-col items-center justify-between rounded-xl bg-neutral-700 p-3 active:cursor-grabbing ${
                  dragIndex === i ? "opacity-40" : ""
                }`}
              >
                <div className="flex flex-1 items-center">
                  <PageThumb
                    pdf={sources[p.src].pdf}
                    pageNumber={p.index + 1}
                    width={p.w}
                    height={p.h}
                    rotation={normAngle(p.rotate + p.extra)}
                    maxSide={150}
                  />
                </div>
                <div className="flex w-full items-center justify-between pt-2">
                  <ThumbButton label={`Rotate page ${i + 1} left`} onClick={() => rotate(p.id, -90)}>
                    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                    <path d="M3 3v5h5" />
                  </ThumbButton>
                  <span className="text-xs text-white" title={sources[p.src].file.name}>
                    {i + 1}
                    {sources.length > 1 && <span className="text-white/60"> · {String.fromCharCode(65 + (p.src % 26))}</span>}
                  </span>
                  <ThumbButton label={`Rotate page ${i + 1} right`} onClick={() => rotate(p.id, 90)}>
                    <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
                    <path d="M21 3v5h-5" />
                  </ThumbButton>
                  <ThumbButton label={`Delete page ${i + 1}`} onClick={() => setPages((prev) => prev.filter((x) => x.id !== p.id))}>
                    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                  </ThumbButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ToolPanel
        title="Organize PDF"
        error={error}
        actionLabel="Save PDF"
        busyLabel="Saving..."
        busy={busy}
        disabled={pages.length === 0 || !changed}
        onAction={save}
      >
        <p className="text-lg leading-8 text-white">
          Drag pages to change their order. Use the buttons under each page to rotate or delete it.
        </p>
        {sources.length > 1 && (
          <ul className="space-y-1 text-xs text-white/90">
            {sources.map((s, i) => (
              <li key={i} className="truncate" title={s.file.name}>
                {String.fromCharCode(65 + (i % 26))}: {s.file.name}
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-3">
          <button type="button" className={`${panelButton} flex-1`} disabled={loading} onClick={() => addInput.current?.click()}>
            {loading ? "Opening..." : "Add PDF"}
          </button>
          <button type="button" className={`${panelButton} flex-1`} disabled={!changed} onClick={() => setPages(original)}>
            Reset
          </button>
        </div>
        <p className="text-sm text-white">
          {pages.length} page{pages.length === 1 ? "" : "s"}
        </p>
      </ToolPanel>
    </main>
  );
}
