"use client";

import { loadPdf } from "@/lib/loadPdf";
import FileConverter from "./FileConverter";

const isPdf = (f: File) =>
  f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");

// PowerPoint caps slides at 56in; keep rendered images to a sane pixel size.
const MAX_SLIDE_IN = 56;
const MAX_IMAGE_PX = 4000;

async function convertPdf(file: File): Promise<Blob> {
  // Heavy libraries are loaded on demand so they stay out of the initial bundle.
  const [pdf, { default: PptxGenJS }] = await Promise.all([
    loadPdf(file),
    import("pptxgenjs"),
  ]);

  const pptx = new PptxGenJS();
  let slideW = 0;
  let slideH = 0;

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const base = page.getViewport({ scale: 1 }); // PDF points
    const wIn = base.width / 72;
    const hIn = base.height / 72;

    if (p === 1) {
      // A deck has one slide size, so the first page sets it.
      const shrink = Math.min(1, MAX_SLIDE_IN / Math.max(wIn, hIn));
      slideW = wIn * shrink;
      slideH = hIn * shrink;
      pptx.defineLayout({ name: "PDF_PAGE", width: slideW, height: slideH });
      pptx.layout = "PDF_PAGE";
    }

    const scale = Math.min(2, MAX_IMAGE_PX / Math.max(base.width, base.height));
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff"; // JPEG has no transparency
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    const image = canvas.toDataURL("image/jpeg", 0.92);
    canvas.width = canvas.height = 0;

    // Pages of a different size are fitted and centered on the slide.
    const fit = Math.min(slideW / wIn, slideH / hIn);
    const w = wIn * fit;
    const h = hIn * fit;
    const slide = pptx.addSlide();
    slide.addImage({ data: image, x: (slideW - w) / 2, y: (slideH - h) / 2, w, h });

    // Keep the page's text as speaker notes so it stays searchable and copyable.
    const content = await page.getTextContent();
    const text = content.items
      .map((it) => ("str" in it ? it.str : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    if (text) slide.addNotes(text);
  }

  return (await pptx.write({ outputType: "blob" })) as Blob;
}

export default function PdfToPowerPoint() {
  return (
    <FileConverter
      title="PDF to PowerPoint"
      selectLabel="Select PDF files"
      hint="Choose PDFs to convert to PowerPoint"
      accept="application/pdf,.pdf"
      isValid={isPdf}
      invalidMessage="Only PDF files are supported."
      addLabel="Add more PDF files"
      actionLabel="Convert to PowerPoint"
      convert={convertPdf}
      outputExt=".pptx"
      resultTitle="Converted to PowerPoint!"
      resultButtonLabel="Download PowerPoint"
      errorMessage={() =>
        "Could not convert these files. Make sure none are encrypted or corrupted."
      }
    />
  );
}
