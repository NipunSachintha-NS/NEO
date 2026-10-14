"use client";

import { loadPdf } from "@/lib/loadPdf";
import FileConverter from "./FileConverter";

class NoTextError extends Error {}

const isPdf = (f: File) =>
  f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");

type Frag = { str: string; x: number; x1: number; y: number; size: number };
type Cell = { text: string; x0: number; x1: number };
type Value = string | number | null;

const NUMBER = /^-?(\d{1,3}(,\d{3})+|\d+)(\.\d+)?$/;

function toValue(text: string): Value {
  // Keep leading-zero codes like "007" as text; turn plain numbers into numbers.
  if (NUMBER.test(text) && !/^-?0\d/.test(text)) return Number(text.replace(/,/g, ""));
  return text;
}

/** Group text fragments into rows (top to bottom), then split each row into cells. */
function toRows(frags: Frag[]): Cell[][] {
  const sorted = [...frags].sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: Frag[][] = [];
  for (const f of sorted) {
    const line = lines[lines.length - 1];
    if (line && Math.abs(line[0].y - f.y) <= Math.max(2, f.size * 0.3)) line.push(f);
    else lines.push([f]);
  }

  return lines.map((line) => {
    line.sort((a, b) => a.x - b.x);
    const cells: Cell[] = [];
    let cur: Cell | null = null;
    let prev: Frag | null = null;
    for (const f of line) {
      const gap = prev ? f.x - prev.x1 : 0;
      // A gap wider than a word space starts a new cell (a new table column).
      if (!cur || gap > prev!.size * 0.9) {
        cur = { text: f.str, x0: f.x, x1: f.x1 };
        cells.push(cur);
      } else {
        cur.text += (gap > f.size * 0.15 && !cur.text.endsWith(" ") ? " " : "") + f.str;
        cur.x1 = f.x1;
      }
      prev = f;
    }
    cells.forEach((c) => (c.text = c.text.trim()));
    return cells.filter((c) => c.text);
  }).filter((cells) => cells.length > 0);
}

/** Column spans: horizontal ranges covered by cells of rows that have 2+ cells, merged. */
function columnSpans(rows: Cell[][]): { x0: number; x1: number }[] {
  const ranges = rows
    .filter((r) => r.length >= 2)
    .flat()
    .map((c) => ({ x0: c.x0, x1: c.x1 }))
    .sort((a, b) => a.x0 - b.x0);
  const spans: { x0: number; x1: number }[] = [];
  for (const r of ranges) {
    const last = spans[spans.length - 1];
    if (last && r.x0 <= last.x1) last.x1 = Math.max(last.x1, r.x1);
    else spans.push({ ...r });
  }
  return spans;
}

// A lone cell in a row (a title or paragraph) is placed by its left edge, since its
// centre says nothing about which column it belongs to.
function columnOf(cell: Cell, spans: { x0: number; x1: number }[], alone: boolean): number {
  if (spans.length === 0) return 0;
  const mid = alone ? cell.x0 : (cell.x0 + cell.x1) / 2;
  let best = 0;
  let bestDist = Infinity;
  spans.forEach((s, i) => {
    const dist = mid < s.x0 ? s.x0 - mid : mid > s.x1 ? mid - s.x1 : 0;
    if (dist < bestDist) {
      best = i;
      bestDist = dist;
    }
  });
  return best;
}

async function convertPdf(file: File): Promise<Blob> {
  // Heavy libraries are loaded on demand so they stay out of the initial bundle.
  const [pdf, { default: writeExcelFile }] = await Promise.all([
    loadPdf(file),
    import("write-excel-file/browser"),
  ]);

  const sheets: { data: Value[][]; sheet: string; columns: { width: number }[] }[] = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const frags: Frag[] = content.items.flatMap((it) =>
      "str" in it && it.str.trim()
        ? [{
            str: it.str,
            x: it.transform[4],
            x1: it.transform[4] + it.width,
            y: it.transform[5],
            size: it.height || Math.abs(it.transform[3]) || 12,
          }]
        : [],
    );
    if (frags.length === 0) continue;

    const rows = toRows(frags);
    const spans = columnSpans(rows);
    const cols = Math.max(1, spans.length);
    const widths = new Array<number>(cols).fill(8);

    const data = rows.map((cells) => {
      const row: Value[] = new Array(cols).fill(null);
      for (const cell of cells) {
        const c = columnOf(cell, spans, cells.length === 1);
        const existing = row[c];
        // Two cells landing in one column are joined rather than overwritten.
        const text = existing === null ? cell.text : `${existing} ${cell.text}`;
        row[c] = existing === null ? toValue(text) : text;
        widths[c] = Math.min(60, Math.max(widths[c], text.length + 2));
      }
      return row;
    });

    sheets.push({ data, sheet: `Page ${p}`, columns: widths.map((width) => ({ width })) });
  }

  if (sheets.length === 0) throw new NoTextError();
  return writeExcelFile(sheets).toBlob();
}

export default function PdfToExcel() {
  return (
    <FileConverter
      title="PDF to Excel"
      selectLabel="Select PDF files"
      hint="Choose PDFs to convert to Excel"
      accept="application/pdf,.pdf"
      isValid={isPdf}
      invalidMessage="Only PDF files are supported."
      addLabel="Add more PDF files"
      actionLabel="Convert to Excel"
      panelHint="Tables are detected from the text layout. Each PDF page becomes a sheet."
      convert={convertPdf}
      outputExt=".xlsx"
      resultTitle="Converted to Excel!"
      resultButtonLabel="Download Excel file"
      errorMessage={(err) =>
        err instanceof NoTextError
          ? "No selectable text found. Scanned PDFs need OCR, which isn't supported yet."
          : "Could not convert these files. Make sure none are encrypted or corrupted."
      }
    />
  );
}
