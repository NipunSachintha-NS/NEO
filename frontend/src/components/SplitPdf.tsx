"use client";

import { useMemo, useState } from "react";
import { loadPdf } from "@/lib/loadPdf";
import { UserError, baseName, isPdf, parseRanges, pdfBlob, userMessage } from "@/lib/pdfTools";
import MergeResult from "./MergeResult";
import PageThumb from "./PageThumb";
import { PickFileScreen, ToolPanel, field, panelButton, segmentClass } from "./ToolShell";

type Pdf = Awaited<ReturnType<typeof loadPdf>>;
type Mode = "ranges" | "pages" | "fixed";
type PageInfo = { w: number; h: number; rotate: number };
type Output = { url: string; name: string };

const MODES: { value: Mode; label: string }[] = [
  { value: "ranges", label: "By ranges" },
  { value: "pages", label: "Pick pages" },
  { value: "fixed", label: "Every N pages" },
];

// Colours for telling the output files apart on the thumbnails.
const PART_COLORS = ["#22c32a", "#2563eb", "#e11d48", "#f59e0b", "#a855f7", "#14b8a6"];

/** The page groups that will each become one output PDF. */
function planGroups(
  mode: Mode,
  total: number,
  ranges: string,
  selected: Set<number>,
  separate: boolean,
  every: number,
): number[][] {
  if (mode === "ranges") return parseRanges(ranges, total);
  if (mode === "pages") {
    const pages = [...selected].sort((a, b) => a - b);
    if (pages.length === 0) throw new UserError("Click the pages you want to extract.");
    return separate ? pages.map((p) => [p]) : [pages];
  }
  if (!Number.isInteger(every) || every < 1) throw new UserError("Enter how many pages each file should have.");
  const groups: number[][] = [];
  for (let start = 0; start < total; start += every) {
    groups.push(Array.from({ length: Math.min(every, total - start) }, (_, i) => start + i));
  }
  return groups;
}

function groupName(base: string, group: number[]) {
  const first = group[0] + 1;
  const last = group[group.length - 1] + 1;
  const contiguous = group.length === last - first + 1;
  return `${base}-${contiguous ? (first === last ? `page-${first}` : `pages-${first}-${last}`) : "selected-pages"}.pdf`;
}

async function splitPdf(file: File, groups: number[][]): Promise<Output> {
  const { PDFDocument } = await import("pdf-lib");
  const src = await PDFDocument.load(await file.arrayBuffer());
  const base = baseName(file.name);

  const parts: { name: string; bytes: Uint8Array }[] = [];
  for (const group of groups) {
    const out = await PDFDocument.create();
    const pages = await out.copyPages(src, group);
    pages.forEach((p) => out.addPage(p));
    parts.push({ name: groupName(base, group), bytes: await out.save() });
  }

  if (parts.length === 1) {
    return { url: URL.createObjectURL(pdfBlob(parts[0].bytes)), name: parts[0].name };
  }
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const used = new Set<string>();
  parts.forEach(({ name, bytes }, i) => {
    const unique = used.has(name) ? name.replace(/\.pdf$/, `-${i + 1}.pdf`) : name;
    used.add(unique);
    zip.file(unique, bytes);
  });
  return { url: URL.createObjectURL(await zip.generateAsync({ type: "blob" })), name: `${base}-split.zip` };
}

export default function SplitPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [pdf, setPdf] = useState<Pdf | null>(null);
  const [pages, setPages] = useState<PageInfo[]>([]);
  const [mode, setMode] = useState<Mode>("ranges");
  const [ranges, setRanges] = useState("");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [separate, setSeparate] = useState(false);
  const [every, setEvery] = useState(1);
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
      const info: PageInfo[] = [];
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n);
        const vp = page.getViewport({ scale: 1, rotation: 0 });
        info.push({ w: vp.width, h: vp.height, rotate: page.rotate });
      }
      if (info.length < 2) throw new UserError("This PDF has only one page, so there's nothing to split.");
      const half = Math.ceil(info.length / 2);
      setRanges(`1-${half}, ${half + 1}-${info.length}`);
      setSelected(new Set());
      setFile(picked);
      setPdf(doc);
      setPages(info);
    } catch (err) {
      console.error("Could not open PDF:", err);
      setError(userMessage(err, "Could not open this PDF. Make sure it isn't encrypted or corrupted."));
    } finally {
      setLoading(false);
    }
  }

  // Which output file each page lands in, for the coloured badges (null = left out).
  const plan = useMemo(() => {
    try {
      const groups = planGroups(mode, pages.length, ranges, selected, separate, every);
      const partOf = pages.map(() => null as number | null);
      groups.forEach((g, gi) => g.forEach((p) => (partOf[p] ??= gi)));
      return { groups, partOf, problem: null };
    } catch (err) {
      return { groups: [], partOf: pages.map(() => null), problem: userMessage(err, "Check the page numbers.") };
    }
  }, [mode, pages, ranges, selected, separate, every]);

  function toggle(i: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  async function run() {
    if (!file || busy) return;
    if (plan.problem) {
      setError(plan.problem);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      setOutput(await splitPdf(file, plan.groups));
    } catch (err) {
      console.error("Could not split PDF:", err);
      setError(userMessage(err, "Could not split this PDF."));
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
        title="PDF has been split!"
        buttonLabel={output.name.endsWith(".zip") ? "Download split PDFs (ZIP)" : "Download PDF"}
        downloads={[output]}
        onBack={closeOutput}
        onDelete={() => {
          closeOutput();
          setFile(null);
          setPdf(null);
          setPages([]);
        }}
      />
    );
  }

  if (!pdf || !file) {
    return (
      <PickFileScreen
        title="Split PDF"
        hint="Split a PDF into several files, or extract the pages you need"
        loading={loading}
        error={error}
        onFiles={open}
      />
    );
  }

  const outputs = plan.groups.length;

  return (
    <main className="flex flex-col bg-black lg:h-[calc(100vh-3.5rem)] lg:flex-row">
      <section className="flex-1 overflow-y-auto p-4 sm:p-8">
        <ul className="flex flex-wrap justify-center gap-5">
          {pages.map((p, i) => {
            const part = plan.partOf[i];
            const picked = mode === "pages" && selected.has(i);
            const color = part === null ? undefined : PART_COLORS[part % PART_COLORS.length];
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => mode === "pages" && toggle(i)}
                  aria-pressed={mode === "pages" ? picked : undefined}
                  aria-label={`Page ${i + 1}`}
                  className={`flex flex-col items-center gap-2 rounded-xl p-3 transition-colors ${
                    mode === "pages" ? "cursor-pointer hover:bg-white/10" : "cursor-default"
                  } ${picked ? "bg-white/15" : ""}`}
                >
                  <div
                    className={`relative ${color ? "" : "opacity-40"}`}
                    style={color ? { outline: `2px solid ${color}`, outlineOffset: 3 } : undefined}
                  >
                    <PageThumb pdf={pdf} pageNumber={i + 1} width={p.w} height={p.h} rotation={p.rotate} />
                    {picked && (
                      <span className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#22c32a] text-white">
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="m5 12 5 5 9-10" />
                        </svg>
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-white/80">
                    {i + 1}
                    {color && part !== null && outputs > 1 && (
                      <span className="ml-2 rounded px-1.5 py-0.5 text-[10px] text-white" style={{ backgroundColor: color }}>
                        File {part + 1}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <ToolPanel
        title="Split PDF"
        error={error}
        actionLabel="Split PDF"
        busyLabel="Splitting..."
        busy={busy}
        disabled={!!plan.problem}
        onAction={run}
      >
        <div className="grid grid-cols-3 gap-2">
          {MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              aria-pressed={mode === m.value}
              onClick={() => setMode(m.value)}
              className={segmentClass(mode === m.value)}
            >
              {m.label}
            </button>
          ))}
        </div>

        {mode === "ranges" && (
          <label className="block text-sm text-white">
            Page ranges
            <input
              type="text"
              value={ranges}
              onChange={(e) => setRanges(e.target.value)}
              placeholder="e.g. 1-3, 4-6, 7"
              className={`${field} mt-2`}
            />
            <span className="mt-2 block text-xs leading-5 text-white/80">
              Each range separated by a comma becomes its own PDF.
            </span>
          </label>
        )}

        {mode === "pages" && (
          <>
            <p className="text-sm leading-6 text-white">Click pages to select them.</p>
            <div className="flex gap-3">
              <button type="button" className={`${panelButton} flex-1`} onClick={() => setSelected(new Set(pages.map((_, i) => i)))}>
                Select all
              </button>
              <button type="button" className={`${panelButton} flex-1`} disabled={selected.size === 0} onClick={() => setSelected(new Set())}>
                Clear
              </button>
            </div>
            <label className="flex items-center gap-2 text-sm text-white">
              <input
                type="checkbox"
                checked={separate}
                onChange={(e) => setSeparate(e.target.checked)}
                className="h-4 w-4 accent-[#22c32a]"
              />
              Save each selected page as its own PDF
            </label>
          </>
        )}

        {mode === "fixed" && (
          <label className="block text-sm text-white">
            Pages per file
            <input
              type="number"
              min={1}
              max={pages.length}
              value={every}
              onChange={(e) => setEvery(Math.floor(Number(e.target.value)))}
              className={`${field} mt-2`}
            />
          </label>
        )}

        <p className="text-sm text-white">
          {plan.problem ??
            (outputs === 1 ? "You'll get 1 PDF." : `You'll get ${outputs} PDFs in a ZIP file.`)}
        </p>
      </ToolPanel>
    </main>
  );
}
