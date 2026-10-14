"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { loadPdf } from "@/lib/loadPdf";
import { exportCropped, type Crop } from "@/lib/pdfCrop";
import CropPageView from "./CropPageView";
import MergeResult from "./MergeResult";

type Pdf = Awaited<ReturnType<typeof loadPdf>>;
type Output = { url: string; name: string };

export default function CropPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [pdf, setPdf] = useState<Pdf | null>(null);
  const [sizes, setSizes] = useState<{ w: number; h: number }[]>([]);
  const [crops, setCrops] = useState<(Crop | null)[]>([]);
  const [activePage, setActivePage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<Output | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function openPdf(e: ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    if (!(picked.type === "application/pdf" || picked.name.toLowerCase().endsWith(".pdf"))) {
      setError("Only PDF files are supported.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const doc = await loadPdf(picked);
      const dims: { w: number; h: number }[] = [];
      for (let n = 1; n <= doc.numPages; n++) {
        // Displayed size, so a page with a rotation flag is shown the way viewers show it.
        const vp = (await doc.getPage(n)).getViewport({ scale: 1 });
        dims.push({ w: vp.width, h: vp.height });
      }
      setFile(picked);
      setPdf(doc);
      setSizes(dims);
      setCrops(dims.map(() => null));
      setActivePage(0);
    } catch (err) {
      console.error("Could not open PDF:", err);
      setError("Could not open this PDF. Make sure it isn't encrypted or corrupted.");
    } finally {
      setLoading(false);
    }
  }

  function setCrop(page: number, crop: Crop | null) {
    setCrops((prev) => prev.map((c, i) => (i === page ? crop : c)));
  }

  function applyToAll() {
    const source = crops[activePage];
    if (source) setCrops((prev) => prev.map(() => source));
  }

  async function save() {
    if (!file || saving) return;
    setSaving(true);
    setError(null);
    try {
      const blob = await exportCropped(file, crops);
      setOutput({
        url: URL.createObjectURL(blob),
        name: file.name.replace(/\.[^.]+$/, "") + "-cropped.pdf",
      });
    } catch (err) {
      console.error("Could not crop PDF:", err);
      setError("Could not crop this PDF.");
    } finally {
      setSaving(false);
    }
  }

  function closeOutput() {
    if (output) URL.revokeObjectURL(output.url);
    setOutput(null);
  }

  function discardAll() {
    closeOutput();
    setPdf(null);
    setFile(null);
    setSizes([]);
    setCrops([]);
  }

  if (output) {
    return (
      <MergeResult
        title="PDF has been cropped!"
        buttonLabel="Download cropped PDF"
        downloads={[output]}
        onBack={closeOutput}
        onDelete={discardAll}
      />
    );
  }

  const fileChooser = (
    <input
      ref={fileInput}
      type="file"
      accept="application/pdf,.pdf"
      onChange={openPdf}
      className="hidden"
    />
  );

  if (!pdf || !file) {
    return (
      <main className="flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center gap-4 bg-black px-4">
        {fileChooser}
        <h1 className="text-4xl font-semibold text-white">Crop PDF</h1>
        <button
          type="button"
          disabled={loading}
          onClick={() => fileInput.current?.click()}
          className="rounded-full border border-[#d4e600] bg-gradient-to-r from-[#0da01a] via-[#4f8f5a] to-[#1c1c1c] px-10 py-2.5 text-lg text-white shadow-[0_3px_4px_rgba(212,230,0,0.35)] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Opening..." : "Select a PDF file"}
        </button>
        <p className="text-sm text-neutral-500">Choose the area of each page to keep</p>
        {error && (
          <p role="alert" className="text-sm text-red-300">
            {error}
          </p>
        )}
      </main>
    );
  }

  const croppedCount = crops.filter(Boolean).length;
  const activeHasCrop = !!crops[activePage];

  return (
    <main className="flex flex-col bg-black lg:h-[calc(100vh-3.5rem)] lg:flex-row">
      {fileChooser}

      {/* Left: pages */}
      <section className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-8">
        {sizes.map((s, i) => (
          <CropPageView
            key={i}
            pdf={pdf}
            pageNumber={i + 1}
            width={s.w}
            height={s.h}
            crop={crops[i]}
            active={i === activePage && sizes.length > 1}
            onChange={(c) => setCrop(i, c)}
            onActivate={() => setActivePage(i)}
          />
        ))}
      </section>

      {/* Right: tool panel */}
      <aside className="flex w-full flex-col border-l border-white/60 bg-neutral-500 lg:w-[404px]">
        <h1 className="border-b border-white/60 py-3 text-center text-4xl font-semibold text-white">
          Crop PDF
        </h1>

        <div className="space-y-6 overflow-y-auto px-6 pt-6">
          <p className="text-lg leading-8 text-white">
            Drag on a page to choose the area to keep. Drag the box to move it, or the green
            squares to resize it.
          </p>

          {sizes.length > 1 && (
            <p className="text-sm leading-6 text-white">
              Each page has its own crop. Select a page by clicking it, then use{" "}
              <strong>Apply to all pages</strong> to copy its crop everywhere.
            </p>
          )}

          <div className="flex gap-3">
            {sizes.length > 1 && (
              <button
                type="button"
                onClick={applyToAll}
                disabled={!activeHasCrop}
                className="flex-1 rounded-lg bg-[#1c1c1c] py-2 text-sm text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
              >
                Apply to all pages
              </button>
            )}
            <button
              type="button"
              onClick={() => setCrops(sizes.map(() => null))}
              disabled={croppedCount === 0}
              className="flex-1 rounded-lg bg-[#1c1c1c] py-2 text-sm text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
            >
              Reset
            </button>
          </div>

          <p className="text-sm text-white">
            {croppedCount === 0
              ? "No pages cropped yet."
              : `${croppedCount} of ${sizes.length} page${sizes.length > 1 ? "s" : ""} will be cropped.`}
          </p>
          <p className="text-xs leading-5 text-white/80">
            Cropping hides the outside area but doesn&apos;t delete it from the file.
          </p>
        </div>

        <div className="mt-auto p-1.5 pt-10">
          {error && (
            <p role="alert" className="px-4 pb-3 text-sm text-red-300">
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={save}
            disabled={saving || croppedCount === 0}
            className="flex w-full items-center justify-center gap-6 rounded-full border border-[#d4e600] bg-gradient-to-r from-[#0da01a] via-[#6aa57a] to-[#1c1c1c] py-6 text-2xl text-white shadow-[0_3px_4px_rgba(212,230,0,0.35)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Cropping..." : "Crop PDF"}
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
