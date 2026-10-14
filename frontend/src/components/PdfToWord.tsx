"use client";

import FileConverter from "./FileConverter";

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
  return (
    <FileConverter
      title="PDF to Word"
      selectLabel="Select PDF files"
      hint="Choose PDFs to convert to Word"
      accept="application/pdf,.pdf"
      isValid={isPdf}
      invalidMessage="Only PDF files are supported."
      addLabel="Add more PDF files"
      actionLabel="Convert to Word"
      convert={convertPdf}
      outputExt=".docx"
      resultTitle="Converted to Word!"
      resultButtonLabel="Download Word file"
      errorMessage={(err) =>
        err instanceof NoTextError
          ? "No selectable text found. Scanned PDFs need OCR, which isn't supported yet."
          : "Could not convert these files. Make sure none are encrypted or corrupted."
      }
    />
  );
}
