"use client";

import { useState } from "react";
import { baseName, isPdf, normAngle, parsePageSet, pdfBlob, userMessage } from "@/lib/pdfTools";
import FileConverter from "./FileConverter";
import { field, segmentClass } from "./ToolShell";

type Which = "all" | "odd" | "even" | "custom";

const ANGLES = [
  { value: 90, label: "Right 90°" },
  { value: 270, label: "Left 90°" },
  { value: 180, label: "180°" },
];

const WHICH: { value: Which; label: string }[] = [
  { value: "all", label: "All" },
  { value: "odd", label: "Odd" },
  { value: "even", label: "Even" },
  { value: "custom", label: "Custom" },
];

async function rotatePdf(file: File, angle: number, which: Which, custom: string): Promise<Blob> {
  const { PDFDocument, degrees } = await import("pdf-lib");
  const doc = await PDFDocument.load(await file.arrayBuffer());
  const pages = doc.getPages();
  const chosen = which === "custom" ? parsePageSet(custom, pages.length) : null;

  pages.forEach((page, i) => {
    const n = i + 1;
    const rotate =
      which === "all" ||
      (which === "odd" && n % 2 === 1) ||
      (which === "even" && n % 2 === 0) ||
      chosen?.has(i);
    if (rotate) page.setRotation(degrees(normAngle(page.getRotation().angle + angle)));
  });

  return pdfBlob(await doc.save());
}

export default function RotatePdf() {
  const [angle, setAngle] = useState(90);
  const [which, setWhich] = useState<Which>("all");
  const [custom, setCustom] = useState("");

  const options = (
    <>
      <div>
        <p className="mb-2 text-sm text-white">Rotation</p>
        <div className="grid grid-cols-3 gap-2">
          {ANGLES.map((a) => (
            <button
              key={a.value}
              type="button"
              aria-pressed={angle === a.value}
              onClick={() => setAngle(a.value)}
              className={segmentClass(angle === a.value)}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm text-white">Pages to rotate</p>
        <div className="grid grid-cols-4 gap-2">
          {WHICH.map((w) => (
            <button
              key={w.value}
              type="button"
              aria-pressed={which === w.value}
              onClick={() => setWhich(w.value)}
              className={segmentClass(which === w.value)}
            >
              {w.label}
            </button>
          ))}
        </div>
        {which === "custom" && (
          <input
            type="text"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder="e.g. 1, 3-5"
            aria-label="Pages to rotate"
            className={`${field} mt-3`}
          />
        )}
      </div>
    </>
  );

  return (
    <FileConverter
      title="Rotate PDF"
      selectLabel="Select PDF files"
      hint="Choose PDFs to rotate"
      accept="application/pdf,.pdf"
      isValid={isPdf}
      invalidMessage="Only PDF files are supported."
      addLabel="Add more PDF files"
      actionLabel="Rotate PDF"
      panelContent={options}
      convert={(file) => rotatePdf(file, angle, which, custom)}
      outputName={(file) => baseName(file.name) + "-rotated.pdf"}
      resultTitle="PDF has been rotated!"
      resultButtonLabel="Download rotated PDF"
      errorMessage={(err) =>
        userMessage(err, "Could not rotate these files. Make sure none are encrypted or corrupted.")
      }
    />
  );
}
