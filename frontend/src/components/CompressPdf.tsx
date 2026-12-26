"use client";

import { useState } from "react";
import { compressPdf, LEVELS, type Level } from "@/lib/pdfCompress";
import { baseName, formatBytes, isPdf } from "@/lib/pdfTools";
import FileConverter, { type ConversionResult } from "./FileConverter";
import { segmentClass } from "./ToolShell";

function describe(results: ConversionResult[]): string {
  const before = results.reduce((sum, r) => sum + r.file.size, 0);
  const after = results.reduce((sum, r) => sum + r.blob.size, 0);
  const saved = Math.round((1 - after / before) * 100);
  if (saved < 1) return "These files are already well compressed.";
  return `${saved}% smaller! ${formatBytes(before)} → ${formatBytes(after)}`;
}

export default function CompressPdf() {
  const [level, setLevel] = useState<Level>("recommended");

  const options = (
    <div>
      <p className="mb-2 text-sm text-white">Compression level</p>
      <div className="space-y-2">
        {(Object.keys(LEVELS) as Level[]).map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={level === l}
            onClick={() => setLevel(l)}
            className={`${segmentClass(level === l)} block w-full px-3 text-left`}
          >
            <span className="block text-sm">{LEVELS[l].label}</span>
            <span className="block font-normal opacity-70">{LEVELS[l].description}</span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <FileConverter
      title="Compress PDF"
      selectLabel="Select PDF files"
      hint="Choose PDFs to make smaller"
      accept="application/pdf,.pdf"
      isValid={isPdf}
      invalidMessage="Only PDF files are supported."
      addLabel="Add more PDF files"
      actionLabel="Compress PDF"
      panelHint="Images are resized and re-encoded. Text and drawings stay sharp."
      panelContent={options}
      convert={(file) => compressPdf(file, level)}
      outputName={(file) => baseName(file.name) + "-compressed.pdf"}
      resultTitle={describe}
      resultButtonLabel="Download compressed PDF"
      errorMessage={() =>
        "Could not compress these files. Make sure none are encrypted or corrupted."
      }
    />
  );
}
