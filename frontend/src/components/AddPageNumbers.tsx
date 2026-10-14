"use client";

import { useState } from "react";
import FileConverter from "./FileConverter";

const isPdf = (f: File) =>
  f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");

type Vertical = "top" | "bottom";
type Horizontal = "left" | "center" | "right";
type Format = "n" | "page-n" | "n-of-total" | "page-n-of-total";

const POSITIONS: { v: Vertical; h: Horizontal; label: string }[] = [
  { v: "top", h: "left", label: "Top left" },
  { v: "top", h: "center", label: "Top centre" },
  { v: "top", h: "right", label: "Top right" },
  { v: "bottom", h: "left", label: "Bottom left" },
  { v: "bottom", h: "center", label: "Bottom centre" },
  { v: "bottom", h: "right", label: "Bottom right" },
];

const FORMATS: { value: Format; label: string }[] = [
  { value: "n", label: "1" },
  { value: "page-n", label: "Page 1" },
  { value: "n-of-total", label: "1 of N" },
  { value: "page-n-of-total", label: "Page 1 of N" },
];

const COLORS = ["#000000", "#555555", "#e11d48", "#2563eb", "#16a34a"];

const MARGIN = 30; // points from the page edge

type Options = {
  v: Vertical;
  h: Horizontal;
  format: Format;
  start: number;
  size: number;
  color: string;
  skipFirst: boolean;
};

function label(format: Format, n: number, last: number): string {
  switch (format) {
    case "n":
      return String(n);
    case "page-n":
      return `Page ${n}`;
    case "n-of-total":
      return `${n} of ${last}`;
    case "page-n-of-total":
      return `Page ${n} of ${last}`;
  }
}

async function numberPages(file: File, o: Options): Promise<Blob> {
  const { PDFDocument, StandardFonts, rgb, degrees } = await import("pdf-lib");
  const doc = await PDFDocument.load(await file.arrayBuffer());
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const last = o.start + pages.length - 1;
  const n = parseInt(o.color.slice(1), 16);
  const color = rgb((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);

  pages.forEach((page, i) => {
    if (o.skipFirst && i === 0) return;
    const text = label(o.format, o.start + i, last);
    const tw = font.widthOfTextAtSize(text, o.size);
    const W = page.getWidth();
    const H = page.getHeight();
    const angle = ((page.getRotation().angle % 360) + 360) % 360;
    // Work in the page as it is displayed, then map back to its unrotated space.
    const Wv = angle % 180 === 0 ? W : H;
    const Hv = angle % 180 === 0 ? H : W;

    const vx = o.h === "left" ? MARGIN : o.h === "center" ? (Wv - tw) / 2 : Wv - MARGIN - tw;
    const vy = o.v === "bottom" ? MARGIN : Hv - MARGIN - o.size;

    const [x, y] =
      angle === 90
        ? [W - vy, vx]
        : angle === 180
          ? [W - vx, H - vy]
          : angle === 270
            ? [vy, H - vx]
            : [vx, vy];

    page.drawText(text, { x, y, size: o.size, font, color, rotate: degrees(angle) });
  });

  return new Blob([(await doc.save()) as BlobPart], { type: "application/pdf" });
}

const field =
  "w-full rounded-md bg-white px-2.5 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-brand";

export default function AddPageNumbers() {
  const [o, setO] = useState<Options>({
    v: "bottom",
    h: "center",
    format: "n",
    start: 1,
    size: 12,
    color: COLORS[0],
    skipFirst: false,
  });
  const set = <K extends keyof Options>(key: K, value: Options[K]) =>
    setO((prev) => ({ ...prev, [key]: value }));

  const options = (
    <>
      <div>
        <p className="mb-2 text-sm text-white">Position</p>
        <div className="grid grid-cols-3 gap-2">
          {POSITIONS.map((p) => {
            const active = o.v === p.v && o.h === p.h;
            return (
              <button
                key={p.label}
                type="button"
                aria-pressed={active}
                onClick={() => setO((prev) => ({ ...prev, v: p.v, h: p.h }))}
                className={`rounded-md py-2 text-xs font-medium transition-colors ${
                  active ? "bg-white text-black" : "bg-[#1c1c1c] text-white hover:bg-black"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      <label className="block text-sm text-white">
        Format
        <select
          value={o.format}
          onChange={(e) => set("format", e.target.value as Format)}
          className={`${field} mt-2`}
        >
          {FORMATS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm text-white">
        Start numbering at
        <input
          type="number"
          min={0}
          max={99999}
          value={o.start}
          onChange={(e) => set("start", Math.max(0, Math.floor(Number(e.target.value) || 0)))}
          className={`${field} mt-2`}
        />
      </label>

      <label className="block text-sm text-white">
        Font size: {o.size}
        <input
          type="range"
          min={8}
          max={24}
          value={o.size}
          onChange={(e) => set("size", Number(e.target.value))}
          className="mt-2 w-full accent-[#22c32a]"
        />
      </label>

      <div>
        <p className="mb-2 text-sm text-white">Colour</p>
        <div className="flex gap-3">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Colour ${c}`}
              aria-pressed={o.color === c}
              onClick={() => set("color", c)}
              className={`h-8 w-8 rounded-full border-2 ${o.color === c ? "border-white" : "border-transparent"}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-white">
        <input
          type="checkbox"
          checked={o.skipFirst}
          onChange={(e) => set("skipFirst", e.target.checked)}
          className="h-4 w-4 accent-[#22c32a]"
        />
        Don&apos;t number the first page
      </label>
    </>
  );

  return (
    <FileConverter
      title="Add Page Numbers"
      selectLabel="Select PDF files"
      hint="Choose PDFs to add page numbers to"
      accept="application/pdf,.pdf"
      isValid={isPdf}
      invalidMessage="Only PDF files are supported."
      addLabel="Add more PDF files"
      actionLabel="Add page numbers"
      panelContent={options}
      convert={(file) => numberPages(file, o)}
      outputName={(file) => file.name.replace(/\.[^.]+$/, "") + "-numbered.pdf"}
      resultTitle="Page numbers added!"
      resultButtonLabel="Download PDF"
      errorMessage={() =>
        "Could not process these files. Make sure none are encrypted or corrupted."
      }
    />
  );
}
