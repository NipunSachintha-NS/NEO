"use client";

import type { loadPdf } from "@/lib/loadPdf";
import { usePageCanvas } from "@/lib/usePageCanvas";

type Pdf = Awaited<ReturnType<typeof loadPdf>>;

/**
 * A small rendering of one page. `width`/`height` are the page's unrotated size
 * in points and `rotation` the absolute angle to show it at.
 */
export default function PageThumb({
  pdf,
  pageNumber,
  width,
  height,
  rotation,
  maxSide = 150,
}: {
  pdf: Pdf;
  pageNumber: number;
  width: number;
  height: number;
  rotation: number;
  maxSide?: number;
}) {
  const sideways = rotation % 180 !== 0;
  const w = sideways ? height : width;
  const h = sideways ? width : height;
  const scale = maxSide / Math.max(w, h);
  const { wrapRef, canvasRef } = usePageCanvas(pdf, pageNumber, scale, rotation);

  return (
    <div
      ref={wrapRef}
      className="relative bg-white shadow-md"
      style={{ width: w * scale, height: h * scale }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
