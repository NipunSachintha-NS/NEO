"use client";

import { useRef, useState, type FormEvent, type PointerEvent } from "react";
import { loadPdf } from "@/lib/loadPdf";
import { exportRedacted, findText, type Box } from "@/lib/pdfRedact";
import { baseName, isPdf } from "@/lib/pdfTools";
import { usePageCanvas } from "@/lib/usePageCanvas";
import MergeResult from "./MergeResult";
import { PickFileScreen, ToolPanel, field, panelButton } from "./ToolShell";

type Pdf = Awaited<ReturnType<typeof loadPdf>>;
type Output = { url: string; name: string };
type Draft = { x0: number; y0: number; x1: number; y1: number };

// CSS pixels per PDF point when a page is shown at full size.
const DISPLAY_SCALE = 1.25;
const MIN_SIDE = 3; // points; smaller drags are treated as clicks

function RedactPage({
  pdf,
  pageNumber,
  width,
  height,
  boxes,
  onAdd,
  onRemove,
}: {
  pdf: Pdf;
  pageNumber: number;
  width: number; // displayed size, in points
  height: number;
  boxes: Box[];
  onAdd: (box: Omit<Box, "id" | "page">) => void;
  onRemove: (id: string) => void;
}) {
  const { wrapRef, canvasRef } = usePageCanvas(pdf, pageNumber, DISPLAY_SCALE);
  const svgRef = useRef<SVGSVGElement>(null);
  const [draft, setDraft] = useState<Draft | null>(null);

  function toPoint(e: { clientX: number; clientY: number }) {
    const r = svgRef.current!.getBoundingClientRect();
    return {
      x: Math.min(Math.max(((e.clientX - r.left) / r.width) * width, 0), width),
      y: Math.min(Math.max(((e.clientY - r.top) / r.height) * height, 0), height),
    };
  }

  function down(e: PointerEvent<SVGSVGElement>) {
    if (e.button !== 0) return;
    e.preventDefault();
    svgRef.current!.setPointerCapture(e.pointerId);
    const p = toPoint(e);
    setDraft({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
  }

  function moveTo(e: PointerEvent<SVGSVGElement>) {
    if (!draft) return;
    const p = toPoint(e);
    setDraft({ ...draft, x1: p.x, y1: p.y });
  }

  function up() {
    if (!draft) return;
    const l = Math.min(draft.x0, draft.x1);
    const r = Math.max(draft.x0, draft.x1);
    const t = Math.min(draft.y0, draft.y1);
    const b = Math.max(draft.y0, draft.y1);
    setDraft(null);
    if (r - l < MIN_SIDE || b - t < MIN_SIDE) return;
    onAdd({ l: l / width, r: r / width, t: t / height, b: b / height });
  }

  return (
    <div
      ref={wrapRef}
      className="relative mx-auto bg-white shadow-lg"
      style={{ width: "100%", maxWidth: width * DISPLAY_SCALE, aspectRatio: `${width} / ${height}` }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full touch-none select-none"
        style={{ cursor: "crosshair" }}
        onPointerDown={down}
        onPointerMove={moveTo}
        onPointerUp={up}
        onPointerCancel={() => setDraft(null)}
      >
        {boxes.map((b) => {
          const x = b.l * width;
          const y = b.t * height;
          return (
            <g key={b.id}>
              <rect x={x} y={y} width={(b.r - b.l) * width} height={(b.b - b.t) * height} fill="rgba(0,0,0,0.8)" stroke="#e11d48" strokeWidth={1} />
              <g
                role="button"
                aria-label="Remove this redaction"
                style={{ cursor: "pointer" }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onRemove(b.id);
                }}
              >
                <circle cx={x + (b.r - b.l) * width} cy={y} r={6} fill="#e11d48" />
                <path
                  d={`M${x + (b.r - b.l) * width - 2.5} ${y - 2.5}l5 5m0 -5l-5 5`}
                  stroke="#fff"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        })}
        {draft && (
          <rect
            x={Math.min(draft.x0, draft.x1)}
            y={Math.min(draft.y0, draft.y1)}
            width={Math.abs(draft.x1 - draft.x0)}
            height={Math.abs(draft.y1 - draft.y0)}
            fill="rgba(0,0,0,0.5)"
            stroke="#e11d48"
            strokeDasharray="4 3"
            pointerEvents="none"
          />
        )}
      </svg>
    </div>
  );
}

export default function RedactPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [pdf, setPdf] = useState<Pdf | null>(null);
  const [sizes, setSizes] = useState<{ w: number; h: number }[]>([]);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [term, setTerm] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchNote, setSearchNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<Output | null>(null);

  async function open([picked]: File[]) {
    if (!isPdf(picked)) {
      setError("Only PDF files are supported.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const doc = await loadPdf(picked);
      const dims: { w: number; h: number }[] = [];
      for (let n = 1; n <= doc.numPages; n++) {
        const vp = (await doc.getPage(n)).getViewport({ scale: 1 });
        dims.push({ w: vp.width, h: vp.height });
      }
      setFile(picked);
      setPdf(doc);
      setSizes(dims);
      setBoxes([]);
    } catch (err) {
      console.error("Could not open PDF:", err);
      setError("Could not open this PDF. Make sure it isn't encrypted or corrupted.");
    } finally {
      setLoading(false);
    }
  }

  async function search(e: FormEvent) {
    e.preventDefault();
    if (!pdf || searching || !term.trim()) return;
    setSearching(true);
    try {
      const found = await findText(pdf, term);
      setBoxes((prev) => [...prev, ...found.map((b) => ({ ...b, id: crypto.randomUUID() }))]);
      setSearchNote(
        found.length === 0
          ? `"${term.trim()}" wasn't found. Scanned pages have no text to search: draw boxes instead.`
          : `Marked ${found.length} match${found.length === 1 ? "" : "es"} for "${term.trim()}".`,
      );
      setTerm("");
    } catch (err) {
      console.error("Search failed:", err);
      setSearchNote("Could not search this PDF.");
    } finally {
      setSearching(false);
    }
  }

  async function save() {
    if (!file || !pdf || busy || boxes.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await exportRedacted(file, pdf, boxes);
      setOutput({ url: URL.createObjectURL(blob), name: baseName(file.name) + "-redacted.pdf" });
    } catch (err) {
      console.error("Could not redact PDF:", err);
      setError("Could not redact this PDF. Make sure it isn't encrypted or corrupted.");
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
        title="PDF has been redacted!"
        buttonLabel="Download redacted PDF"
        downloads={[output]}
        onBack={closeOutput}
        onDelete={() => {
          closeOutput();
          setFile(null);
          setPdf(null);
          setSizes([]);
          setBoxes([]);
        }}
      />
    );
  }

  if (!pdf || !file) {
    return (
      <PickFileScreen
        title="Redact PDF"
        hint="Permanently black out sensitive text and images"
        loading={loading}
        error={error}
        onFiles={open}
      />
    );
  }

  const pagesAffected = new Set(boxes.map((b) => b.page)).size;

  return (
    <main className="flex flex-col bg-black lg:h-[calc(100vh-3.5rem)] lg:flex-row">
      <section className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-8">
        {sizes.map((s, i) => (
          <RedactPage
            key={i}
            pdf={pdf}
            pageNumber={i + 1}
            width={s.w}
            height={s.h}
            boxes={boxes.filter((b) => b.page === i)}
            onAdd={(b) => setBoxes((prev) => [...prev, { ...b, page: i, id: crypto.randomUUID() }])}
            onRemove={(id) => setBoxes((prev) => prev.filter((b) => b.id !== id))}
          />
        ))}
      </section>

      <ToolPanel
        title="Redact PDF"
        error={error}
        actionLabel="Redact PDF"
        busyLabel="Redacting..."
        busy={busy}
        disabled={boxes.length === 0}
        onAction={save}
      >
        <p className="text-lg leading-8 text-white">
          Drag on a page to cover an area. Click the red × to remove a box.
        </p>

        <form onSubmit={search} className="space-y-2">
          <label className="block text-sm text-white" htmlFor="redact-search">
            Find and mark text
          </label>
          <div className="flex gap-2">
            <input
              id="redact-search"
              type="text"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="e.g. a name or account number"
              className={field}
            />
            <button type="submit" className={panelButton} disabled={searching || !term.trim()}>
              {searching ? "..." : "Mark"}
            </button>
          </div>
          {searchNote && <p className="text-xs leading-5 text-white/90">{searchNote}</p>}
        </form>

        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-white">
            {boxes.length === 0
              ? "Nothing marked yet."
              : `${boxes.length} area${boxes.length === 1 ? "" : "s"} on ${pagesAffected} page${pagesAffected === 1 ? "" : "s"}.`}
          </p>
          <button type="button" className={panelButton} disabled={boxes.length === 0} onClick={() => setBoxes([])}>
            Clear all
          </button>
        </div>

        <p className="text-xs leading-5 text-white/80">
          Redacted pages are saved as images, so the hidden content is removed from the file
          for good. Their text can no longer be selected.
        </p>
      </ToolPanel>
    </main>
  );
}
