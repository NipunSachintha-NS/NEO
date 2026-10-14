"use client";

import { renderToCanvas } from "@/lib/renderCanvas";
import FileConverter from "./FileConverter";

const isDocx = (f: File) => f.name.toLowerCase().endsWith(".docx");

// A4 at 96dpi, with 56px (~15mm) margins around the content area.
const PAGE_W = 794;
const PAGE_H = 1123;
const MARGIN = 56;
const CONTENT_W = PAGE_W - MARGIN * 2;
const CONTENT_H = PAGE_H - MARGIN * 2;

async function convertDocx(file: File): Promise<Blob> {
  // Heavy libraries are loaded on demand so they stay out of the initial bundle.
  const [{ default: mammoth }, { jsPDF }] = await Promise.all([
    import("mammoth"),
    import("jspdf"),
  ]);
  const { value: html } = await mammoth.convertToHtml({
    arrayBuffer: await file.arrayBuffer(),
  });

  const content = document.createElement("div");
  content.style.cssText =
    `position:fixed;left:-10000px;top:0;width:${CONTENT_W}px;background:#fff;color:#000;` +
    "font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;";
  content.innerHTML =
    // The app's CSS reset strips default heading/list styles, so restore them here.
    "<style>table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px}" +
    "img{max-width:100%}p{margin:0 0 8px}h1,h2,h3,h4,h5,h6{font-weight:700;margin:12px 0 6px}" +
    "h1{font-size:2em}h2{font-size:1.5em}h3{font-size:1.17em}ul{list-style:disc;padding-left:28px}" +
    "ol{list-style:decimal;padding-left:28px}a{color:#0563c1;text-decoration:underline}</style>" +
    html;
  document.body.appendChild(content);
  try {
    // Wait for embedded images so the measured height is final.
    await Promise.all(
      Array.from(content.querySelectorAll("img")).map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((r) => {
              img.onload = img.onerror = r;
            }),
      ),
    );

    const pageCount = Math.max(1, Math.ceil(content.scrollHeight / CONTENT_H));
    const pdf = new jsPDF({
      unit: "px",
      format: [PAGE_W, PAGE_H],
      hotfixes: ["px_scaling"],
    });
    for (let i = 0; i < pageCount; i++) {
      // Render one page-sized slice at a time to stay under canvas size limits.
      const canvas = await renderToCanvas(content, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        y: i * CONTENT_H,
        height: CONTENT_H,
        windowHeight: Math.max(content.scrollHeight, CONTENT_H),
      });
      if (i > 0) pdf.addPage([PAGE_W, PAGE_H]);
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", MARGIN, MARGIN, CONTENT_W, CONTENT_H);
    }
    return pdf.output("blob");
  } finally {
    content.remove();
  }
}

export default function WordToPdf() {
  return (
    <FileConverter
      title="Word to PDF"
      selectLabel="Select Word files"
      hint="Choose .docx documents to convert"
      accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      isValid={isDocx}
      invalidMessage="Only .docx files are supported."
      addLabel="Add more Word files"
      actionLabel="Convert to PDF"
      convert={convertDocx}
      outputExt=".pdf"
      resultTitle="Converted to PDF!"
      resultButtonLabel="Download PDF"
      errorMessage={() =>
        "Could not convert these files. Make sure they are valid .docx documents."
      }
    />
  );
}
