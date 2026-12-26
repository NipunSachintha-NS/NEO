"use client";

import { useState } from "react";
import { loadPdf } from "@/lib/loadPdf";
import { baseName, displayedToUnrotated, isPdf, normAngle, pdfBlob, userMessage } from "@/lib/pdfTools";
import FileConverter from "./FileConverter";
import { field } from "./ToolShell";

const LANGUAGES = [
  { code: "eng", label: "English" },
  { code: "sin", label: "Sinhala" },
  { code: "tam", label: "Tamil" },
  { code: "hin", label: "Hindi" },
  { code: "spa", label: "Spanish" },
  { code: "fra", label: "French" },
  { code: "deu", label: "German" },
  { code: "por", label: "Portuguese" },
  { code: "ita", label: "Italian" },
  { code: "rus", label: "Russian" },
  { code: "ara", label: "Arabic" },
  { code: "chi_sim", label: "Chinese (Simplified)" },
  { code: "jpn", label: "Japanese" },
];

// ~300dpi is what Tesseract reads best; cap the size so huge pages stay manageable.
const OCR_SCALE = 300 / 72;
const MAX_PX = 5000;

/**
 * Adds an invisible, selectable text layer to every page that has no text yet.
 * Tesseract writes the recognised words as a text-only PDF page (in a font that
 * covers any script), which is laid exactly over the original page, so the page
 * keeps its original look and quality.
 */
async function ocrPdf(file: File, language: string): Promise<Blob> {
  const pdf = await loadPdf(file);
  const { PDFDocument, degrees } = await import("pdf-lib");
  const doc = await PDFDocument.load(await file.arrayBuffer());
  const { createWorker } = await import("tesseract.js");
  // Documents in other languages often mix in English, so read both.
  const worker = await createWorker(language === "eng" ? "eng" : `${language}+eng`);

  try {
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const existing = await page.getTextContent();
      if (existing.items.some((item) => "str" in item && item.str.trim())) continue;

      const size = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({
        scale: Math.min(OCR_SCALE, MAX_PX / Math.max(size.width, size.height)),
      });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;

      const { data } = await worker.recognize(canvas, { pdfTextOnly: true }, { pdf: true, text: true });
      canvas.width = canvas.height = 0;
      if (!data.pdf || !data.text.trim()) continue;

      const [layer] = await doc.embedPdf(new Uint8Array(data.pdf));
      const target = doc.getPage(n - 1);
      const box = target.getCropBox();
      const angle = normAngle(target.getRotation().angle);
      const sideways = angle % 180 !== 0;
      // The OCR ran on the page as displayed; map that back onto the stored page.
      const origin = displayedToUnrotated(0, 0, angle, box.width, box.height);
      target.drawPage(layer, {
        x: box.x + origin.x,
        y: box.y + origin.y,
        width: sideways ? box.height : box.width,
        height: sideways ? box.width : box.height,
        rotate: degrees(angle),
      });
    }
  } finally {
    await worker.terminate();
  }

  return pdfBlob(await doc.save());
}

export default function OcrPdf() {
  const [language, setLanguage] = useState("eng");

  const options = (
    <>
      <label className="block text-sm text-white">
        Document language
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className={`${field} mt-2`}
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
      </label>
      <p className="text-xs leading-5 text-white/80">
        Your files never leave your device. The first time you use a language, its
        recognition data (a few MB) is downloaded once.
      </p>
    </>
  );

  return (
    <FileConverter
      title="OCR PDF"
      selectLabel="Select PDF files"
      hint="Choose scanned PDFs to make searchable"
      accept="application/pdf,.pdf"
      isValid={isPdf}
      invalidMessage="Only PDF files are supported."
      addLabel="Add more PDF files"
      actionLabel="Make searchable"
      panelHint="Recognises the text in scanned pages so you can search, select and copy it. Pages that already have text are left as they are."
      panelContent={options}
      convert={(file) => ocrPdf(file, language)}
      outputName={(file) => baseName(file.name) + "-ocr.pdf"}
      resultTitle="Your PDF is now searchable!"
      resultButtonLabel="Download searchable PDF"
      errorMessage={(err) =>
        userMessage(err, "Could not read these files. Make sure none are encrypted or corrupted, and that you're online.")
      }
    />
  );
}
