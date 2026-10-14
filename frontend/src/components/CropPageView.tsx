"use client";

import { useRef, type PointerEvent } from "react";
import type { loadPdf } from "@/lib/loadPdf";
import { clampCrop, type Crop } from "@/lib/pdfCrop";
import { usePageCanvas } from "@/lib/usePageCanvas";

type Pdf = Awaited<ReturnType<typeof loadPdf>>;
type Pt = { x: number; y: number };
type Handle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

type Gesture =
  | { kind: "new"; start: Pt }
  | { kind: "move"; start: Pt; orig: Crop }
  | { kind: "resize"; handle: Handle; orig: Crop };

// CSS pixels per PDF point when the page is shown at full size.
const DISPLAY_SCALE = 1.25;
const HANDLE = 9; // handle size, in PDF points

const CURSORS: Record<Handle, string> = {
  nw: "nwse-resize",
  se: "nwse-resize",
  ne: "nesw-resize",
  sw: "nesw-resize",
  n: "ns-resize",
  s: "ns-resize",
  e: "ew-resize",
  w: "ew-resize",
};

type Props = {
  pdf: Pdf;
  pageNumber: number; // 1-based
  width: number; // displayed page size, in PDF points
  height: number;
  crop: Crop | null;
  active: boolean;
  onChange: (crop: Crop | null) => void;
  onActivate: () => void;
};

export default function CropPageView({
  pdf,
  pageNumber,
  width,
  height,
  crop,
  active,
  onChange,
  onActivate,
}: Props) {
  const { wrapRef, canvasRef } = usePageCanvas(pdf, pageNumber, DISPLAY_SCALE);
  const svgRef = useRef<SVGSVGElement>(null);
  const gesture = useRef<Gesture | null>(null);

  function toPoint(e: { clientX: number; clientY: number }): Pt {
    const r = svgRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * width,
      y: ((e.clientY - r.top) / r.height) * height,
    };
  }

  function begin(e: PointerEvent, g: Gesture) {
    // preventDefault stops the browser starting a text selection or native drag,
    // which would cancel the pointer gesture partway through.
    e.preventDefault();
    e.stopPropagation();
    onActivate();
    svgRef.current!.setPointerCapture(e.pointerId);
    gesture.current = g;
  }

  function onMove(e: PointerEvent<SVGSVGElement>) {
    const g = gesture.current;
    if (!g) return;
    const p = toPoint(e);
    const fx = p.x / width;
    const fy = p.y / height;

    if (g.kind === "new") {
      // Ignore tiny movements so a plain click doesn't create a crop.
      if (Math.abs(p.x - g.start.x) < 4 && Math.abs(p.y - g.start.y) < 4) return;
      const sx = g.start.x / width;
      const sy = g.start.y / height;
      onChange(clampCrop({ l: Math.min(sx, fx), t: Math.min(sy, fy), r: Math.max(sx, fx), b: Math.max(sy, fy) }));
    } else if (g.kind === "move") {
      const w = g.orig.r - g.orig.l;
      const h = g.orig.b - g.orig.t;
      const l = Math.min(Math.max(g.orig.l + (p.x - g.start.x) / width, 0), 1 - w);
      const t = Math.min(Math.max(g.orig.t + (p.y - g.start.y) / height, 0), 1 - h);
      onChange({ l, t, r: l + w, b: t + h });
    } else {
      const c = { ...g.orig };
      if (g.handle.includes("w")) c.l = fx;
      if (g.handle.includes("e")) c.r = fx;
      if (g.handle.includes("n")) c.t = fy;
      if (g.handle.includes("s")) c.b = fy;
      onChange(clampCrop(c));
    }
  }

  function onUp() {
    gesture.current = null;
  }

  const box = crop && {
    x: crop.l * width,
    y: crop.t * height,
    w: (crop.r - crop.l) * width,
    h: (crop.b - crop.t) * height,
  };

  const handles =
    box &&
    (
      [
        ["nw", box.x, box.y],
        ["n", box.x + box.w / 2, box.y],
        ["ne", box.x + box.w, box.y],
        ["e", box.x + box.w, box.y + box.h / 2],
        ["se", box.x + box.w, box.y + box.h],
        ["s", box.x + box.w / 2, box.y + box.h],
        ["sw", box.x, box.y + box.h],
        ["w", box.x, box.y + box.h / 2],
      ] as [Handle, number, number][]
    );

  return (
    <div
      ref={wrapRef}
      className={`relative mx-auto bg-white shadow-lg ${active ? "ring-2 ring-brand" : ""}`}
      style={{ width: "100%", maxWidth: width * DISPLAY_SCALE, aspectRatio: `${width} / ${height}` }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full touch-none select-none"
        style={{ cursor: "crosshair" }}
        onPointerDown={(e) => begin(e, { kind: "new", start: toPoint(e) })}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {box && crop && handles && (
          <>
            {/* dim everything outside the area that will be kept */}
            <path
              d={`M0 0H${width}V${height}H0Z M${box.x} ${box.y}h${box.w}v${box.h}h${-box.w}Z`}
              fill="rgba(0,0,0,0.55)"
              fillRule="evenodd"
              pointerEvents="none"
            />
            <rect
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              fill="transparent"
              stroke="#22c32a"
              strokeWidth={1.5}
              strokeDasharray="6 4"
              style={{ cursor: "move" }}
              onPointerDown={(e) => begin(e, { kind: "move", start: toPoint(e), orig: crop })}
            />
            {handles.map(([h, cx, cy]) => (
              <rect
                key={h}
                x={cx - HANDLE / 2}
                y={cy - HANDLE / 2}
                width={HANDLE}
                height={HANDLE}
                fill="#22c32a"
                stroke="#fff"
                strokeWidth={1}
                style={{ cursor: CURSORS[h] }}
                onPointerDown={(e) => begin(e, { kind: "resize", handle: h, orig: crop })}
              />
            ))}
          </>
        )}
      </svg>
    </div>
  );
}
