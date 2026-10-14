"use client";

import type JSZip from "jszip";
import { loadPdf } from "@/lib/loadPdf";
import FileConverter from "./FileConverter";

const isPdf = (f: File) =>
  f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");

// 2x PDF points is ~144dpi; cap very large pages to keep canvases a sane size.
const SCALE = 2;
const MAX_IMAGE_PX = 5000;

// A single page comes back as a JPG; several pages are bundled into a ZIP of JPGs.
async function convertPdf(file: File): Promise<Blob> {
  const base = file.name.replace(/\.[^.]+$/, "");
  const pdf = await loadPdf(file);
  const pad = String(pdf.numPages).length;
  let zip: JSZip | null = null;
  if (pdf.numPages > 1) {
    const { default: JSZipClass } = await import("jszip");
    zip = new JSZipClass();
  }

  let single: Blob | null = null;
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const pts = page.getViewport({ scale: 1 });
    const scale = Math.min(SCALE, MAX_IMAGE_PX / Math.max(pts.width, pts.height));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff"; // JPEG has no transparency
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;

    const jpeg = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/jpeg", 0.92),
    );
    canvas.width = canvas.height = 0;

    if (zip) zip.file(`${base}-page-${String(p).padStart(pad, "0")}.jpg`, jpeg);
    else single = jpeg;
  }

  return zip ? zip.generateAsync({ type: "blob" }) : single!;
}

export default function PdfToJpg() {
  return (
    <FileConverter
      title="PDF to JPG"
      selectLabel="Select PDF files"
      hint="Choose PDFs to convert to JPG images"
      accept="application/pdf,.pdf"
      isValid={isPdf}
      invalidMessage="Only PDF files are supported."
      addLabel="Add more PDF files"
      actionLabel="Convert to JPG"
      panelHint="Each page becomes a JPG. PDFs with several pages download as a ZIP of images."
      convert={convertPdf}
      outputName={(file, blob) =>
        file.name.replace(/\.[^.]+$/, "") + (blob.type === "image/jpeg" ? ".jpg" : ".zip")
      }
      resultTitle="Converted to JPG!"
      resultButtonLabel="Download images"
      errorMessage={() =>
        "Could not convert these files. Make sure none are encrypted or corrupted."
      }
    />
  );
}
