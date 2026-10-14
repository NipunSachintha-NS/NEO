"use client";

import { renderToCanvas } from "@/lib/renderCanvas";
import FileConverter from "./FileConverter";

class NoSlidesError extends Error {}

const isPptx = (f: File) => f.name.toLowerCase().endsWith(".pptx");

async function convertPptx(file: File): Promise<Blob> {
  // Heavy libraries are loaded on demand so they stay out of the initial bundle.
  const [{ init }, { jsPDF }] = await Promise.all([
    import("pptx-preview"),
    import("jspdf"),
  ]);

  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-10000px;top:0;";
  document.body.appendChild(host);
  try {
    const previewer = init(host, { width: 960, height: 540, mode: "list" });
    await previewer.preview(await file.arrayBuffer());

    const slides = Array.from(
      host.querySelectorAll<HTMLElement>(".pptx-preview-slide-wrapper"),
    );
    if (slides.length === 0) throw new NoSlidesError();

    let pdf: InstanceType<typeof jsPDF> | null = null;
    for (const slide of slides) {
      const canvas = await renderToCanvas(slide, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
      });
      const { width, height } = canvas;
      const orientation = width >= height ? "landscape" : "portrait";
      if (!pdf) {
        pdf = new jsPDF({
          orientation,
          unit: "px",
          format: [width, height],
          hotfixes: ["px_scaling"],
        });
      } else {
        pdf.addPage([width, height], orientation);
      }
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, width, height);
    }
    return pdf!.output("blob");
  } finally {
    host.remove();
  }
}

export default function PowerPointToPdf() {
  return (
    <FileConverter
      title="PowerPoint to PDF"
      selectLabel="Select PowerPoint files"
      hint="Choose .pptx presentations to convert"
      accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
      isValid={isPptx}
      invalidMessage="Only .pptx files are supported."
      addLabel="Add more PowerPoint files"
      actionLabel="Convert to PDF"
      convert={convertPptx}
      outputExt=".pdf"
      resultTitle="Converted to PDF!"
      resultButtonLabel="Download PDF"
      errorMessage={(err) =>
        err instanceof NoSlidesError
          ? "No slides found in this presentation."
          : "Could not convert these files. Make sure they are valid .pptx presentations."
      }
    />
  );
}
