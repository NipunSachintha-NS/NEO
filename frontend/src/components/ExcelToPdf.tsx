"use client";

import { renderToCanvas } from "@/lib/renderCanvas";
import FileConverter from "./FileConverter";

class NoDataError extends Error {}

const isXlsx = (f: File) => f.name.toLowerCase().endsWith(".xlsx");

// Landscape A4 at 96dpi, with 40px margins around the content area.
const PAGE_W = 1123;
const PAGE_H = 794;
const MARGIN = 40;
const CONTENT_W = PAGE_W - MARGIN * 2;
const CONTENT_H = PAGE_H - MARGIN * 2;

type Cell = string | number | boolean | Date | null;

function cellText(v: Cell | undefined): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toLocaleDateString();
  return String(v);
}

function buildTitle(name: string): HTMLElement {
  const h = document.createElement("div");
  h.textContent = name;
  h.style.cssText = "font-size:16px;font-weight:700;margin:0 0 8px;";
  return h;
}

function buildTable(rows: Cell[][], cols: number): HTMLTableElement {
  const table = document.createElement("table");
  table.style.cssText =
    "border-collapse:collapse;width:max-content;max-width:100%;font-size:12px;line-height:16px;";
  for (const row of rows) {
    const tr = document.createElement("tr");
    for (let c = 0; c < cols; c++) {
      const td = document.createElement("td");
      td.textContent = cellText(row[c]);
      td.style.cssText =
        "border:1px solid #999;padding:4px 8px;overflow-wrap:break-word;" +
        (typeof row[c] === "number" ? "text-align:right;" : "");
      tr.appendChild(td);
    }
    table.appendChild(tr);
  }
  return table;
}

async function convertXlsx(file: File): Promise<Blob> {
  // Heavy libraries are loaded on demand so they stay out of the initial bundle.
  const [{ default: readExcelFile }, { jsPDF }] =
    await Promise.all([
      import("read-excel-file/universal"),
      import("jspdf"),
    ]);
  const sheets = (await readExcelFile(await file.arrayBuffer())).filter((s) =>
    s.data.some((row) => row.some((c) => c !== null && c !== "")),
  );
  if (sheets.length === 0) throw new NoDataError();

  const host = document.createElement("div");
  host.style.cssText =
    `position:fixed;left:-10000px;top:0;width:${CONTENT_W}px;background:#fff;color:#000;` +
    "font-family:Arial,Helvetica,sans-serif;";
  document.body.appendChild(host);

  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "px",
    format: [PAGE_W, PAGE_H],
    hotfixes: ["px_scaling"],
  });
  let first = true;

  try {
    for (const { sheet, data } of sheets) {
      const cols = Math.max(...data.map((r) => r.length));
      const rows = data as Cell[][];

      // Measure the title and each row so pages can be split between rows.
      const probe = document.createElement("div");
      const probeTitle = buildTitle(sheet);
      const probeTable = buildTable(rows, cols);
      probe.append(probeTitle, probeTable);
      host.appendChild(probe);
      const titleH = probeTitle.offsetHeight + 8;
      const rowHeights = Array.from(probeTable.rows).map((r) => r.offsetHeight);
      probe.remove();

      let start = 0;
      while (start < rows.length) {
        let used = start === 0 ? titleH : 0;
        let end = start;
        while (
          end < rows.length &&
          (end === start || used + rowHeights[end] <= CONTENT_H)
        ) {
          used += rowHeights[end];
          end++;
        }

        const page = document.createElement("div");
        if (start === 0) page.appendChild(buildTitle(sheet));
        page.appendChild(buildTable(rows.slice(start, end), cols));
        host.appendChild(page);
        const canvas = await renderToCanvas(page, {
          scale: 2,
          backgroundColor: "#ffffff",
        });
        page.remove();

        if (!first) pdf.addPage([PAGE_W, PAGE_H], "landscape");
        first = false;
        // Canvas is rendered at 2x; shrink only if the table is wider than the page.
        const fit = Math.min(1, CONTENT_W / (canvas.width / 2));
        const w = (canvas.width / 2) * fit;
        const h = (canvas.height / 2) * fit;
        pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", MARGIN, MARGIN, w, h);
        start = end;
      }
    }
    return pdf.output("blob");
  } finally {
    host.remove();
  }
}

export default function ExcelToPdf() {
  return (
    <FileConverter
      title="Excel to PDF"
      selectLabel="Select Excel files"
      hint="Choose .xlsx spreadsheets to convert"
      accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      isValid={isXlsx}
      invalidMessage="Only .xlsx files are supported."
      addLabel="Add more Excel files"
      actionLabel="Convert to PDF"
      convert={convertXlsx}
      outputExt=".pdf"
      resultTitle="Converted to PDF!"
      resultButtonLabel="Download PDF"
      errorMessage={(err) =>
        err instanceof NoDataError
          ? "This spreadsheet has no data to convert."
          : "Could not convert these files. Make sure they are valid .xlsx workbooks."
      }
    />
  );
}
