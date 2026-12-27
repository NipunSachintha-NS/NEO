"use client";

import { useRef, useState } from "react";
import type { PDFFont, PDFImage } from "pdf-lib";
import {
  UserError,
  baseName,
  displayedToUnrotated,
  isPdf,
  normAngle,
  parsePageSet,
  pdfBlob,
  userMessage,
} from "@/lib/pdfTools";
import FileConverter from "./FileConverter";
import { field, panelButton, segmentClass } from "./ToolShell";

type Kind = "text" | "image";
type Place = "tl" | "tc" | "tr" | "ml" | "mc" | "mr" | "bl" | "bc" | "br" | "tile";

type Options = {
  kind: Kind;
  text: string;
  size: number;
  color: string;
  opacity: number; // 0..1
  angle: number; // degrees, counter-clockwise
  place: Place;
  imageScale: number; // fraction of page width
  pages: string; // empty = all
};

const PLACES: Place[] = ["tl", "tc", "tr", "ml", "mc", "mr", "bl", "bc", "br"];
const COLORS = ["#e11d48", "#000000", "#555555", "#2563eb", "#16a34a"];
const ANGLES = [0, 45, 90, -45];
const MARGIN = 36;

type Mark =
  | { kind: "text"; font: PDFFont; text: string }
  | { kind: "image"; image: PDFImage; ratio: number; textHeight?: number };

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}

// Standard PDF fonts only cover Latin text, so other scripts are drawn as a picture.
async function textAsPng(text: string, color: string): Promise<{ png: ArrayBuffer; ratio: number }> {
  const px = 160;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const font = `bold ${px}px sans-serif`;
  ctx.font = font;
  const width = Math.ceil(ctx.measureText(text).width) + px / 2;
  canvas.width = width;
  canvas.height = Math.ceil(px * 1.4);
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.fillText(text, px / 4, canvas.height / 2);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"),
  );
  return { png: await blob.arrayBuffer(), ratio: canvas.width / canvas.height };
}

async function watermarkPdf(file: File, o: Options, imageFile: File | null): Promise<Blob> {
  const { PDFDocument, StandardFonts, rgb, degrees } = await import("pdf-lib");
  const doc = await PDFDocument.load(await file.arrayBuffer());
  const pages = doc.getPages();
  const chosen = o.pages.trim() ? parsePageSet(o.pages, pages.length) : null;

  let mark: Mark;
  if (o.kind === "text") {
    const text = o.text.trim();
    if (!text) throw new UserError("Enter the watermark text.");
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    try {
      font.encodeText(text);
      mark = { kind: "text", font, text };
    } catch {
      const { png, ratio } = await textAsPng(text, o.color);
      mark = { kind: "image", image: await doc.embedPng(png), ratio, textHeight: o.size * 1.4 };
    }
  } else {
    if (!imageFile) throw new UserError("Choose an image for the watermark.");
    const bytes = await imageFile.arrayBuffer();
    const image = /png$/i.test(imageFile.type) || /\.png$/i.test(imageFile.name)
      ? await doc.embedPng(bytes)
      : await doc.embedJpg(bytes);
    mark = { kind: "image", image, ratio: image.width / image.height };
  }

  const { r, g, b } = hexToRgb(o.color);
  const theta = (o.angle * Math.PI) / 180;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);

  pages.forEach((page, i) => {
    if (chosen && !chosen.has(i)) return;
    const box = page.getCropBox();
    const angle = normAngle(page.getRotation().angle);
    // Lay the mark out on the page as displayed, then map it back to PDF space.
    const Wv = angle % 180 === 0 ? box.width : box.height;
    const Hv = angle % 180 === 0 ? box.height : box.width;

    let w: number;
    let h: number;
    if (mark.kind === "text") {
      w = mark.font.widthOfTextAtSize(mark.text, o.size);
      h = mark.font.heightAtSize(o.size, { descender: false });
    } else if (mark.textHeight) {
      h = mark.textHeight;
      w = h * mark.ratio;
    } else {
      w = Wv * o.imageScale;
      h = w / mark.ratio;
    }
    // Size of the rotated mark's bounding box.
    const bw = Math.abs(w * cos) + Math.abs(h * sin);
    const bh = Math.abs(w * sin) + Math.abs(h * cos);

    const centers: [number, number][] = [];
    if (o.place === "tile") {
      const stepX = bw + 60;
      const stepY = bh + 60;
      for (let y = stepY / 2; y < Hv + stepY / 2; y += stepY) {
        for (let x = stepX / 2; x < Wv + stepX / 2; x += stepX) centers.push([x, y]);
      }
    } else {
      const col = o.place[1];
      const row = o.place[0];
      const cx = col === "l" ? MARGIN + bw / 2 : col === "r" ? Wv - MARGIN - bw / 2 : Wv / 2;
      const cy = row === "b" ? MARGIN + bh / 2 : row === "t" ? Hv - MARGIN - bh / 2 : Hv / 2;
      centers.push([cx, cy]);
    }

    for (const [cx, cy] of centers) {
      // pdf-lib rotates around the mark's bottom-left corner, so work back from the centre.
      const sx = cx - (w / 2) * cos + (h / 2) * sin;
      const sy = cy - (w / 2) * sin - (h / 2) * cos;
      const p = displayedToUnrotated(sx, sy, angle, box.width, box.height);
      const common = {
        x: box.x + p.x,
        y: box.y + p.y,
        opacity: o.opacity,
        rotate: degrees(angle + o.angle),
      };
      if (mark.kind === "text") {
        page.drawText(mark.text, { ...common, size: o.size, font: mark.font, color: rgb(r, g, b) });
      } else {
        page.drawImage(mark.image, { ...common, width: w, height: h });
      }
    }
  });

  return pdfBlob(await doc.save());
}

const PLACE_LABELS: Record<Place, string> = {
  tl: "Top left",
  tc: "Top centre",
  tr: "Top right",
  ml: "Middle left",
  mc: "Centre",
  mr: "Middle right",
  bl: "Bottom left",
  bc: "Bottom centre",
  br: "Bottom right",
  tile: "Tile",
};

export default function WatermarkPdf() {
  const [o, setO] = useState<Options>({
    kind: "text",
    text: "CONFIDENTIAL",
    size: 48,
    color: COLORS[0],
    opacity: 0.3,
    angle: 45,
    place: "mc",
    imageScale: 0.4,
    pages: "",
  });
  const [image, setImage] = useState<File | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Options>(key: K, value: Options[K]) =>
    setO((prev) => ({ ...prev, [key]: value }));

  const options = (
    <>
      <div className="grid grid-cols-2 gap-2">
        {(["text", "image"] as Kind[]).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={o.kind === k}
            onClick={() => set("kind", k)}
            className={segmentClass(o.kind === k)}
          >
            {k === "text" ? "Text" : "Image"}
          </button>
        ))}
      </div>

      {o.kind === "text" ? (
        <>
          <label className="block text-sm text-white">
            Text
            <input
              type="text"
              value={o.text}
              maxLength={200}
              onChange={(e) => set("text", e.target.value)}
              className={`${field} mt-2`}
            />
          </label>
          <label className="block text-sm text-white">
            Font size: {o.size}
            <input
              type="range"
              min={12}
              max={120}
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
        </>
      ) : (
        <>
          <input
            ref={imageInput}
            type="file"
            accept="image/jpeg,image/png,.jpg,.jpeg,.png"
            className="hidden"
            onChange={(e) => {
              setImage(e.target.files?.[0] ?? null);
              e.target.value = "";
            }}
          />
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => imageInput.current?.click()} className={panelButton}>
              {image ? "Change image" : "Choose image"}
            </button>
            <span className="truncate text-sm text-white" title={image?.name}>
              {image ? image.name : "JPG or PNG"}
            </span>
          </div>
          <label className="block text-sm text-white">
            Width: {Math.round(o.imageScale * 100)}% of the page
            <input
              type="range"
              min={10}
              max={100}
              value={Math.round(o.imageScale * 100)}
              onChange={(e) => set("imageScale", Number(e.target.value) / 100)}
              className="mt-2 w-full accent-[#22c32a]"
            />
          </label>
        </>
      )}

      <div>
        <p className="mb-2 text-sm text-white">Position</p>
        <div className="grid grid-cols-3 gap-2">
          {PLACES.map((p) => (
            <button
              key={p}
              type="button"
              aria-label={PLACE_LABELS[p]}
              title={PLACE_LABELS[p]}
              aria-pressed={o.place === p}
              onClick={() => set("place", p)}
              className={`${segmentClass(o.place === p)} h-8`}
            >
              <span className="mx-auto block h-2 w-2 rounded-full bg-current" />
            </button>
          ))}
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm text-white">
          <input
            type="checkbox"
            checked={o.place === "tile"}
            onChange={(e) => set("place", e.target.checked ? "tile" : "mc")}
            className="h-4 w-4 accent-[#22c32a]"
          />
          Repeat across the whole page
        </label>
      </div>

      <div>
        <p className="mb-2 text-sm text-white">Rotation</p>
        <div className="grid grid-cols-4 gap-2">
          {ANGLES.map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={o.angle === a}
              onClick={() => set("angle", a)}
              className={segmentClass(o.angle === a)}
            >
              {a}°
            </button>
          ))}
        </div>
      </div>

      <label className="block text-sm text-white">
        Opacity: {Math.round(o.opacity * 100)}%
        <input
          type="range"
          min={5}
          max={100}
          value={Math.round(o.opacity * 100)}
          onChange={(e) => set("opacity", Number(e.target.value) / 100)}
          className="mt-2 w-full accent-[#22c32a]"
        />
      </label>

      <label className="block text-sm text-white">
        Pages
        <input
          type="text"
          value={o.pages}
          onChange={(e) => set("pages", e.target.value)}
          placeholder="All pages, or e.g. 1, 3-5"
          className={`${field} mt-2`}
        />
      </label>
    </>
  );

  return (
    <FileConverter
      title="Add Watermark"
      selectLabel="Select PDF files"
      hint="Choose PDFs to stamp with text or an image"
      accept="application/pdf,.pdf"
      isValid={isPdf}
      invalidMessage="Only PDF files are supported."
      addLabel="Add more PDF files"
      actionLabel="Add watermark"
      panelContent={options}
      convert={(file) => watermarkPdf(file, o, image)}
      outputName={(file) => baseName(file.name) + "-watermarked.pdf"}
      resultTitle="Watermark added!"
      resultButtonLabel="Download PDF"
      errorMessage={(err) =>
        userMessage(err, "Could not add the watermark. Make sure no file is encrypted or corrupted.")
      }
    />
  );
}
