"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { canvasToBlob, normAngle, pdfBlob } from "@/lib/pdfTools";
import MergeResult from "./MergeResult";
import { PickFileScreen, ThumbButton, ToolPanel, panelButton, primaryButton, segmentClass } from "./ToolShell";

type Shot = { id: string; blob: Blob; url: string; rotate: number };
type Filter = "original" | "gray" | "bw";
type PageSize = "fit" | "a4";
type Output = { url: string; name: string };

const FILTERS: { value: Filter; label: string; css: string }[] = [
  { value: "original", label: "Original", css: "none" },
  { value: "gray", label: "Greyscale", css: "grayscale(1)" },
  { value: "bw", label: "Document", css: "grayscale(1) contrast(1.8) brightness(1.15)" },
];

const MAX_PX = 3000;
const A4: [number, number] = [595.28, 841.89];
const A4_MARGIN = 20;

const isImage = (f: File) => /^image\/(jpeg|png|webp)$/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name);

/** Greyscale and contrast done by hand, as not every browser supports canvas filters. */
function applyFilter(ctx: CanvasRenderingContext2D, w: number, h: number, filter: Filter) {
  if (filter === "original") return;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const contrast = filter === "bw" ? 1.8 : 1;
  const brightness = filter === "bw" ? 1.15 : 1;
  for (let i = 0; i < d.length; i += 4) {
    const grey = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) * brightness;
    const v = (grey - 128) * contrast + 128;
    d[i] = d[i + 1] = d[i + 2] = v < 0 ? 0 : v > 255 ? 255 : v;
  }
  ctx.putImageData(img, 0, 0);
}

async function buildPdf(shots: Shot[], filter: Filter, size: PageSize): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;

  for (const shot of shots) {
    const bitmap = await createImageBitmap(shot.blob);
    const shrink = Math.min(1, MAX_PX / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * shrink);
    const h = Math.round(bitmap.height * shrink);
    const sideways = shot.rotate % 180 !== 0;
    canvas.width = sideways ? h : w;
    canvas.height = sideways ? w : h;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((shot.rotate * Math.PI) / 180);
    ctx.drawImage(bitmap, -w / 2, -h / 2, w, h);
    ctx.restore();
    bitmap.close();
    applyFilter(ctx, canvas.width, canvas.height, filter);

    const image = await doc.embedJpg(await (await canvasToBlob(canvas, "image/jpeg", 0.85)).arrayBuffer());
    const ratio = canvas.width / canvas.height;
    if (size === "fit") {
      const pw = A4[0];
      doc.addPage([pw, pw / ratio]).drawImage(image, { x: 0, y: 0, width: pw, height: pw / ratio });
    } else {
      const [pw, ph] = ratio > 1 ? [A4[1], A4[0]] : A4;
      const fit = Math.min((pw - 2 * A4_MARGIN) / canvas.width, (ph - 2 * A4_MARGIN) / canvas.height);
      const iw = canvas.width * fit;
      const ih = canvas.height * fit;
      doc.addPage([pw, ph]).drawImage(image, { x: (pw - iw) / 2, y: (ph - ih) / 2, width: iw, height: ih });
    }
  }
  canvas.width = canvas.height = 0;
  return pdfBlob(await doc.save());
}

function Camera({ onCapture, onClose }: { onCapture: (blob: Blob) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let stopped = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      queueMicrotask(() => setError("This browser can't use the camera here. Upload photos instead."));
      return;
    }
    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 2560 }, height: { ideal: 1440 } },
        audio: false,
      })
      .then((s) => {
        if (stopped) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (video.current) video.current.srcObject = s;
      })
      .catch((err: unknown) => {
        console.warn("Camera unavailable:", err);
        setError(
          err instanceof DOMException && err.name === "NotAllowedError"
            ? "Camera access was blocked. Allow it in your browser's site settings, or upload photos instead."
            : "No camera was found. Upload photos instead.",
        );
      });
    return () => {
      stopped = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function capture() {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d")!.drawImage(v, 0, 0);
    setFlash(true);
    setTimeout(() => setFlash(false), 150);
    onCapture(await canvasToBlob(canvas, "image/jpeg", 0.92));
  }

  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-6 bg-black/95 p-4" role="dialog" aria-label="Camera">
      {error ? (
        <p role="alert" className="max-w-md text-center text-red-300">
          {error}
        </p>
      ) : (
        <div className="relative max-h-[70vh] max-w-full">
          <video
            ref={video}
            autoPlay
            playsInline
            muted
            onLoadedMetadata={() => setReady(true)}
            className="max-h-[70vh] max-w-full rounded-lg bg-neutral-900"
          />
          {flash && <div className="absolute inset-0 rounded-lg bg-white/70" />}
          {!ready && <p className="absolute inset-0 flex items-center justify-center text-white/70">Starting camera...</p>}
        </div>
      )}
      <div className="flex gap-4">
        {!error && (
          <button type="button" className={primaryButton} disabled={!ready} onClick={capture}>
            Capture page
          </button>
        )}
        <button type="button" className={`${panelButton} px-8 text-base`} onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
}

export default function ScanPdf() {
  const [shots, setShots] = useState<Shot[]>([]);
  const [camera, setCamera] = useState(false);
  const [filter, setFilter] = useState<Filter>("bw");
  const [size, setSize] = useState<PageSize>("a4");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<Output | null>(null);
  const addInput = useRef<HTMLInputElement>(null);
  const shotsRef = useRef<Shot[]>([]);

  useEffect(() => {
    shotsRef.current = shots;
  }, [shots]);
  // Release preview URLs when leaving the page.
  useEffect(() => () => shotsRef.current.forEach((s) => URL.revokeObjectURL(s.url)), []);

  function addBlobs(blobs: Blob[]) {
    setShots((prev) => [
      ...prev,
      ...blobs.map((blob) => ({ id: crypto.randomUUID(), blob, url: URL.createObjectURL(blob), rotate: 0 })),
    ]);
  }

  function addFiles(files: File[]) {
    const images = files.filter(isImage);
    setError(images.length < files.length ? "Only JPG, PNG and WebP photos are supported." : null);
    addBlobs(images);
  }

  function onAddInput(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    addFiles(files);
  }

  function remove(id: string) {
    const shot = shots.find((s) => s.id === id);
    if (shot) URL.revokeObjectURL(shot.url);
    setShots((prev) => prev.filter((s) => s.id !== id));
  }

  function move(from: number, to: number) {
    if (from === to) return;
    setShots((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }

  async function create() {
    if (busy || shots.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await buildPdf(shots, filter, size);
      setOutput({ url: URL.createObjectURL(blob), name: `scan-${new Date().toISOString().slice(0, 10)}.pdf` });
    } catch (err) {
      console.error("Could not create PDF:", err);
      setError("Could not create the PDF. Make sure the photos are valid images.");
    } finally {
      setBusy(false);
    }
  }

  function closeOutput() {
    if (output) URL.revokeObjectURL(output.url);
    setOutput(null);
  }

  const cameraView = camera && <Camera onCapture={(b) => addBlobs([b])} onClose={() => setCamera(false)} />;

  if (output) {
    return (
      <MergeResult
        title="Your scan is ready!"
        buttonLabel="Download PDF"
        downloads={[output]}
        onBack={closeOutput}
        onDelete={() => {
          closeOutput();
          shots.forEach((s) => URL.revokeObjectURL(s.url));
          setShots([]);
        }}
      />
    );
  }

  if (shots.length === 0) {
    return (
      <>
        {cameraView}
        <PickFileScreen
          title="Scan to PDF"
          hint="Photograph documents with your camera, or upload photos of them"
          selectLabel="Upload photos"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          multiple
          loading={false}
          error={error}
          onFiles={addFiles}
        >
          <button type="button" className={primaryButton} onClick={() => setCamera(true)}>
            Use camera
          </button>
        </PickFileScreen>
      </>
    );
  }

  const filterCss = FILTERS.find((f) => f.value === filter)!.css;

  return (
    <main className="flex flex-col bg-black lg:h-[calc(100vh-3.5rem)] lg:flex-row">
      {cameraView}
      <input
        ref={addInput}
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        multiple
        onChange={onAddInput}
        className="hidden"
      />

      <section className="flex-1 overflow-y-auto p-4 sm:p-8">
        <ul className="flex flex-wrap justify-center gap-5">
          {shots.map((s, i) => (
            <li
              key={s.id}
              draggable
              onDragStart={() => setDragIndex(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null) move(dragIndex, i);
                setDragIndex(null);
              }}
              onDragEnd={() => setDragIndex(null)}
              className={`flex h-[250px] w-[200px] cursor-grab flex-col items-center justify-between rounded-xl bg-neutral-700 p-3 active:cursor-grabbing ${
                dragIndex === i ? "opacity-40" : ""
              }`}
            >
              <div className="flex h-[180px] w-[170px] items-center justify-center overflow-hidden">
                {/* Blob URLs can't go through next/image. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.url}
                  alt={`Page ${i + 1}`}
                  draggable={false}
                  className="max-h-[170px] max-w-[170px] bg-white object-contain shadow-md transition-transform"
                  style={{ transform: `rotate(${s.rotate}deg)`, filter: filterCss }}
                />
              </div>
              <div className="flex w-full items-center justify-between pt-2">
                <ThumbButton
                  label={`Rotate page ${i + 1}`}
                  onClick={() =>
                    setShots((prev) => prev.map((x) => (x.id === s.id ? { ...x, rotate: normAngle(x.rotate + 90) } : x)))
                  }
                >
                  <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
                  <path d="M21 3v5h-5" />
                </ThumbButton>
                <span className="text-xs text-white">{i + 1}</span>
                <ThumbButton label={`Delete page ${i + 1}`} onClick={() => remove(s.id)}>
                  <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                </ThumbButton>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <ToolPanel
        title="Scan to PDF"
        error={error}
        actionLabel="Create PDF"
        busyLabel="Creating..."
        busy={busy}
        disabled={shots.length === 0}
        onAction={create}
      >
        <div className="flex gap-3">
          <button type="button" className={`${panelButton} flex-1`} onClick={() => setCamera(true)}>
            Take photo
          </button>
          <button type="button" className={`${panelButton} flex-1`} onClick={() => addInput.current?.click()}>
            Add photos
          </button>
        </div>

        <div>
          <p className="mb-2 text-sm text-white">Look</p>
          <div className="grid grid-cols-3 gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={filter === f.value}
                onClick={() => setFilter(f.value)}
                className={segmentClass(filter === f.value)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm text-white">Page size</p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["a4", "A4"],
                ["fit", "Fit to photo"],
              ] as [PageSize, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={size === value}
                onClick={() => setSize(value)}
                className={segmentClass(size === value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-sm text-white">
          {shots.length} page{shots.length === 1 ? "" : "s"}. Drag to reorder.
        </p>
      </ToolPanel>
    </main>
  );
}
