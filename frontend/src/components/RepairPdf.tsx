"use client";

import { loadPdf } from "@/lib/loadPdf";
import { UserError, baseName, canvasToBlob, isPdf, pdfBlob, userMessage } from "@/lib/pdfTools";
import FileConverter from "./FileConverter";

// pdf-lib reads a file object by object instead of trusting its cross-reference
// table, so copying every page it finds into a fresh document rebuilds a damaged
// table, broken trailer or truncated end.
async function rebuild(bytes: Uint8Array): Promise<Uint8Array> {
  const { PDFDocument } = await import("pdf-lib");
  const src = await PDFDocument.load(bytes, {
    ignoreEncryption: true,
    throwOnInvalidObject: false,
    updateMetadata: false,
  });
  if (src.isEncrypted) {
    throw new UserError("This PDF is password-protected. Remove the password with Unlock PDF first.");
  }
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, src.getPageIndices());
  if (pages.length === 0) throw new Error("No pages found");
  pages.forEach((p) => out.addPage(p));
  return out.save();
}

// Last resort: let pdf.js (which has its own recovery) draw each page, and keep the
// pictures. Text is no longer selectable, but the content is saved.
async function rasterize(file: File): Promise<Uint8Array> {
  const pdf = await loadPdf(file);
  const { PDFDocument } = await import("pdf-lib");
  const out = await PDFDocument.create();
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const size = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    const image = await out.embedJpg(await (await canvasToBlob(canvas)).arrayBuffer());
    canvas.width = canvas.height = 0;
    out.addPage([size.width, size.height]).drawImage(image, { x: 0, y: 0, width: size.width, height: size.height });
  }
  return out.save();
}

async function repairPdf(file: File): Promise<Blob> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    return pdfBlob(await rebuild(bytes));
  } catch (err) {
    if (err instanceof UserError) throw err;
    console.warn("Rebuilding failed, falling back to rendering the pages:", err);
  }
  try {
    return pdfBlob(await rasterize(file));
  } catch (err) {
    console.error("Rendering failed too:", err);
    throw new UserError(`${file.name} is too badly damaged to recover.`);
  }
}

export default function RepairPdf() {
  return (
    <FileConverter
      title="Repair PDF"
      selectLabel="Select PDF files"
      hint="Choose damaged PDFs to recover"
      accept="application/pdf,.pdf"
      isValid={isPdf}
      invalidMessage="Only PDF files are supported."
      addLabel="Add more PDF files"
      actionLabel="Repair PDF"
      panelHint="Rebuilds the file's structure and recovers every page that can still be read."
      convert={repairPdf}
      outputName={(file) => baseName(file.name) + "-repaired.pdf"}
      resultTitle="PDF has been repaired!"
      resultButtonLabel="Download repaired PDF"
      errorMessage={(err) => userMessage(err, "Could not repair these files.")}
    />
  );
}
