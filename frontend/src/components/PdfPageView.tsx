"use client";

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import type { loadPdf } from "@/lib/loadPdf";
import {
  BASELINE,
  HIGHLIGHT_COLOR,
  bbox,
  moveItem,
  type Item,
  type NewItem,
  type Pt,
  type Tool,
} from "@/lib/pdfEdit";

type Pdf = Awaited<ReturnType<typeof loadPdf>>;

// CSS pixels per PDF point when the page is shown at full size.
export const DISPLAY_SCALE = 1.25;

type Draft =
  | { type: "draw"; points: Pt[] }
  | { type: "rect"; x: number; y: number; w: number; h: number };

type Gesture =
  | { kind: "draw" }
  | { kind: "rect"; x0: number; y0: number }
  | { kind: "move"; start: Pt; orig: Item }
  | { kind: "resize"; orig: Item };

type Props = {
  pdf: Pdf;
  pageNumber: number; // 1-based
  width: number; // PDF points
  height: number;
  items: Item[];
  tool: Tool;
  color: string;
  textSize: number;
  penWidth: number;
  selectedId: string | null;
  pendingImage: { src: string; blob: Blob; ratio: number } | null;
  onAdd: (item: NewItem) => void;
  onBeginChange: () => void;
  onPatch: (id: string, fn: (item: Item) => Item) => void;
  onSelect: (id: string | null) => void;
};

export default function PdfPageView({
  pdf,
  pageNumber,
  width,
  height,
  items,
  tool,
  color,
  textSize,
  penWidth,
  selectedId,
  pendingImage,
  onAdd,
  onBeginChange,
  onPatch,
  onSelect,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const gesture = useRef<Gesture | null>(null);
  // Enter commits the text and unmounts the input, whose blur must not commit again.
  const textDone = useRef(false);
  const [visible, setVisible] = useState(false);
  const [draft, setDraftState] = useState<Draft | null>(null);
  // The in-progress shape is mirrored in a ref so pointer-up never reads stale state.
  const draftRef = useRef<Draft | null>(null);
  const [textDraft, setTextDraft] = useState<{ x: number; y: number; scale: number } | null>(null);

  // Render the page only once it is near the viewport.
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
      // rotation: 0 shows the page unrotated so edits line up with PDF coordinates.
      const viewport = page.getViewport({ scale: DISPLAY_SCALE * dpr, rotation: 0 });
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
  }, [visible, pdf, pageNumber]);

  function setDraft(d: Draft | null) {
    draftRef.current = d;
    setDraftState(d);
  }

  function toPoint(e: { clientX: number; clientY: number }): Pt {
    const r = svgRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * width,
      y: ((e.clientY - r.top) / r.height) * height,
    };
  }

  function onBackgroundDown(e: PointerEvent<SVGSVGElement>) {
    // Stops the browser starting a text selection or native drag, which would
    // cancel the pointer gesture partway through. (Text clicks are left alone so
    // the input that opens on click can take focus.)
    if (tool !== "text") e.preventDefault();
    const p = toPoint(e);
    if (tool === "select") {
      onSelect(null);
    } else if (tool === "text") {
      // Handled in onClick: opening the input on pointer-down would let the browser's
      // default focus handling blur it straight away.
    } else if (tool === "image") {
      if (!pendingImage) return;
      const w = Math.min(150, width * 0.4);
      const h = w / pendingImage.ratio;
      onAdd({
        type: "image",
        x: p.x - w / 2,
        y: p.y - h / 2,
        w,
        h,
        src: pendingImage.src,
        blob: pendingImage.blob,
      });
    } else if (tool === "draw") {
      svgRef.current!.setPointerCapture(e.pointerId);
      gesture.current = { kind: "draw" };
      setDraft({ type: "draw", points: [p] });
    } else {
      svgRef.current!.setPointerCapture(e.pointerId);
      gesture.current = { kind: "rect", x0: p.x, y0: p.y };
      setDraft({ type: "rect", x: p.x, y: p.y, w: 0, h: 0 });
    }
  }

  function onBackgroundClick(e: MouseEvent<SVGSVGElement>) {
    if (tool !== "text") return;
    const p = toPoint(e);
    const r = svgRef.current!.getBoundingClientRect();
    textDone.current = false;
    setTextDraft({ x: p.x, y: p.y, scale: r.width / width });
  }

  function onMove(e: PointerEvent<SVGSVGElement>) {
    const g = gesture.current;
    if (!g) return;
    const p = toPoint(e);
    if (g.kind === "draw") {
      const d = draftRef.current;
      if (d?.type === "draw") setDraft({ ...d, points: [...d.points, p] });
    } else if (g.kind === "rect") {
      setDraft({
        type: "rect",
        x: Math.min(g.x0, p.x),
        y: Math.min(g.y0, p.y),
        w: Math.abs(p.x - g.x0),
        h: Math.abs(p.y - g.y0),
      });
    } else if (g.kind === "move") {
      onPatch(g.orig.id, () => moveItem(g.orig, p.x - g.start.x, p.y - g.start.y));
    } else if (g.kind === "resize" && (g.orig.type === "rect" || g.orig.type === "image")) {
      const o = g.orig;
      const w = Math.max(10, p.x - o.x);
      const h = o.type === "image" ? w * (o.h / o.w) : Math.max(10, p.y - o.y);
      onPatch(o.id, () => ({ ...o, w, h }));
    }
  }

  function onUp() {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    const d = draftRef.current;
    if (g.kind === "draw" && d?.type === "draw") {
      onAdd({ type: "draw", points: d.points, color, width: penWidth });
    } else if (g.kind === "rect" && d?.type === "rect" && d.w > 3 && d.h > 3) {
      onAdd({
        type: "rect",
        kind: tool === "whiteout" ? "whiteout" : "highlight",
        x: d.x,
        y: d.y,
        w: d.w,
        h: d.h,
        color: HIGHLIGHT_COLOR,
      });
    }
    setDraft(null);
  }

  function startItemGesture(e: PointerEvent, item: Item, kind: "move" | "resize") {
    if (tool !== "select") return;
    e.preventDefault();
    e.stopPropagation();
    onSelect(item.id);
    onBeginChange();
    svgRef.current!.setPointerCapture(e.pointerId);
    gesture.current =
      kind === "move" ? { kind: "move", start: toPoint(e), orig: item } : { kind: "resize", orig: item };
  }

  function commitText(value: string) {
    if (textDone.current) return;
    textDone.current = true;
    const text = value.trim();
    if (text && textDraft) {
      onAdd({ type: "text", x: textDraft.x, y: textDraft.y, text, size: textSize, color });
    }
    setTextDraft(null);
  }

  const selected = items.find((i) => i.id === selectedId);
  const box = selected ? bbox(selected) : null;
  const canResize = selected && (selected.type === "rect" || selected.type === "image");
  const pointer = tool === "select" ? "auto" : "none";

  return (
    <div
      ref={wrapRef}
      className="relative mx-auto bg-white shadow-lg"
      style={{ width: "100%", maxWidth: width * DISPLAY_SCALE, aspectRatio: `${width} / ${height}` }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full touch-none select-none"
        style={{ cursor: tool === "select" ? "default" : tool === "text" ? "text" : "crosshair" }}
        onPointerDown={onBackgroundDown}
        onClick={onBackgroundClick}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {items.map((it) => {
          const common = {
            style: { pointerEvents: pointer, cursor: tool === "select" ? "move" : undefined } as const,
            onPointerDown: (e: PointerEvent) => startItemGesture(e, it, "move"),
          };
          if (it.type === "text") {
            return (
              <text
                key={it.id}
                x={it.x}
                y={it.y + it.size * BASELINE}
                fontSize={it.size}
                fill={it.color}
                fontFamily="Helvetica, Arial, sans-serif"
                xmlSpace="preserve"
                {...common}
              >
                {it.text}
              </text>
            );
          }
          if (it.type === "draw") {
            const pts = it.points.map((p) => `${p.x},${p.y}`).join(" ");
            return (
              <g key={it.id} {...common}>
                <polyline
                  points={pts}
                  fill="none"
                  stroke={it.color}
                  strokeWidth={it.width}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* wider invisible stroke so thin lines are easy to grab */}
                <polyline points={pts} fill="none" stroke="transparent" strokeWidth={Math.max(it.width, 10)} />
              </g>
            );
          }
          if (it.type === "rect") {
            return (
              <rect
                key={it.id}
                x={it.x}
                y={it.y}
                width={it.w}
                height={it.h}
                fill={it.kind === "whiteout" ? "#ffffff" : it.color}
                style={{
                  ...common.style,
                  mixBlendMode: it.kind === "highlight" ? "multiply" : undefined,
                }}
                onPointerDown={common.onPointerDown}
              />
            );
          }
          return (
            <image
              key={it.id}
              href={it.src}
              x={it.x}
              y={it.y}
              width={it.w}
              height={it.h}
              preserveAspectRatio="none"
              {...common}
            />
          );
        })}

        {draft?.type === "draw" && (
          <polyline
            points={draft.points.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke={color}
            strokeWidth={penWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {draft?.type === "rect" && (
          <rect
            x={draft.x}
            y={draft.y}
            width={draft.w}
            height={draft.h}
            fill={tool === "whiteout" ? "#ffffff" : HIGHLIGHT_COLOR}
            stroke={tool === "whiteout" ? "#999" : undefined}
            strokeDasharray={tool === "whiteout" ? "3 2" : undefined}
            style={{ mixBlendMode: tool === "whiteout" ? undefined : "multiply" }}
          />
        )}

        {box && tool === "select" && (
          <g pointerEvents="none">
            <rect
              x={box.x - 2}
              y={box.y - 2}
              width={box.w + 4}
              height={box.h + 4}
              fill="none"
              stroke="#22c32a"
              strokeWidth={1}
              strokeDasharray="4 3"
            />
          </g>
        )}
        {box && canResize && tool === "select" && selected && (
          <circle
            cx={box.x + box.w + 2}
            cy={box.y + box.h + 2}
            r={5}
            fill="#22c32a"
            stroke="#fff"
            strokeWidth={1}
            style={{ cursor: "nwse-resize" }}
            onPointerDown={(e) => startItemGesture(e, selected, "resize")}
          />
        )}
      </svg>

      {textDraft && (
        <input
          autoFocus
          type="text"
          aria-label="Text to add"
          className="absolute min-w-24 border border-dashed border-brand bg-white/70 p-0 leading-none outline-none"
          style={{
            left: `${(textDraft.x / width) * 100}%`,
            top: `${(textDraft.y / height) * 100}%`,
            fontSize: textSize * textDraft.scale,
            color,
            fontFamily: "Helvetica, Arial, sans-serif",
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitText(e.currentTarget.value);
            if (e.key === "Escape") setTextDraft(null);
            e.stopPropagation();
          }}
          onBlur={(e) => commitText(e.currentTarget.value)}
        />
      )}
    </div>
  );
}
