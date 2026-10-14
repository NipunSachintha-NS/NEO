"use client";

import { useEffect, useRef, useState } from "react";
import type { loadPdf } from "./loadPdf";

type Pdf = Awaited<ReturnType<typeof loadPdf>>;

// Draws one PDF page onto a canvas, but only once its wrapper is near the viewport,
// so long documents don't render every page up front.
// `rotation` overrides the page's own rotation (0 = show the page unrotated).
export function usePageCanvas(pdf: Pdf, pageNumber: number, displayScale: number, rotation?: number) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "800px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let task: { cancel: () => void; promise: Promise<unknown> } | null = null;
    (async () => {
      const page = await pdf.getPage(pageNumber);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({
        scale: displayScale * dpr,
        ...(rotation === undefined ? {} : { rotation }),
      });
      const canvas = canvasRef.current;
      if (!canvas || cancelled) return;
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      task = page.render({ canvas, canvasContext: ctx, viewport });
      await task.promise.catch(() => {});
    })();
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [visible, pdf, pageNumber, displayScale, rotation]);

  return { wrapRef, canvasRef };
}
