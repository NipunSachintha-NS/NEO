import type { loadPdf } from "./loadPdf";
import { canvasToBlob, pdfBlob } from "./pdfTools";

type Pdf = Awaited<ReturnType<typeof loadPdf>>;

/** An area to black out, as fractions (0..1) of the page as displayed, from the top-left. */
export type Box = { id: string; page: number; l: number; t: number; r: number; b: number };

// ~200dpi: redacted pages stay readable without becoming huge.
const RASTER_SCALE = 200 / 72;
const MAX_PX = 4000;

/**
 * Finds every occurrence of `term` (case-insensitive) and returns a box around each.
 * Matches inside a longer run of text are located proportionally, so the box
 * covers just the matched characters, with a little padding.
 */
export async function findText(pdf: Pdf, term: string): Promise<Omit<Box, "id">[]> {
  const needle = term.trim().toLowerCase();
  if (!needle) return [];
  const found: Omit<Box, "id">[] = [];

  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const vp = page.getViewport({ scale: 1 });
    const { items } = await page.getTextContent();

    for (const item of items) {
      if (!("str" in item) || !item.str) continue;
      const hay = item.str.toLowerCase();
      const [a, b, c, d, e, f] = item.transform as number[];
      const len = Math.hypot(a, b) || 1;
      const dir = [a / len, b / len]; // text direction, in PDF space
      const up = [-dir[1], dir[0]];
      const height = Math.hypot(c, d);

      for (let at = hay.indexOf(needle); at !== -1; at = hay.indexOf(needle, at + needle.length)) {
        const from = (at / hay.length) * item.width;
        const to = ((at + needle.length) / hay.length) * item.width;
        const corners = [
          [from, -0.25 * height],
          [to, -0.25 * height],
          [from, 0.95 * height],
          [to, 0.95 * height],
        ].map(([along, across]) =>
          vp.convertToViewportPoint(e + dir[0] * along + up[0] * across, f + dir[1] * along + up[1] * across),
        );
        const xs = corners.map((p) => p[0]);
        const ys = corners.map((p) => p[1]);
        const pad = 1.5;
        found.push({
          page: n - 1,
          l: Math.max(0, (Math.min(...xs) - pad) / vp.width),
          t: Math.max(0, (Math.min(...ys) - pad) / vp.height),
          r: Math.min(1, (Math.max(...xs) + pad) / vp.width),
          b: Math.min(1, (Math.max(...ys) + pad) / vp.height),
        });
      }
    }
  }
  return found;
}

/**
 * Pages with redactions are replaced by a picture of the page with the areas
 * painted black, so the hidden text, images and annotations are gone from the
 * file rather than just covered. Other pages are copied unchanged.
 */
export async function exportRedacted(file: File, pdf: Pdf, boxes: Box[]): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  const src = await PDFDocument.load(await file.arrayBuffer());
  const out = await PDFDocument.create();

  const redacted = new Set(boxes.map((b) => b.page));
  // Copy only the untouched pages: anything copied ends up in the file, even unused.
  const kept = src.getPageIndices().filter((i) => !redacted.has(i));
  const copies = new Map((await out.copyPages(src, kept)).map((p, k) => [kept[k], p]));

  for (let i = 0; i < src.getPageCount(); i++) {
    const copy = copies.get(i);
    if (copy) {
      out.addPage(copy);
      continue;
    }
    const page = await pdf.getPage(i + 1);
    const size = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({
      scale: Math.min(RASTER_SCALE, MAX_PX / Math.max(size.width, size.height)),
    });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;

    ctx.fillStyle = "#000000";
    for (const b of boxes) {
      if (b.page !== i) continue;
      const x = Math.floor(b.l * canvas.width);
      const y = Math.floor(b.t * canvas.height);
      ctx.fillRect(x, y, Math.ceil(b.r * canvas.width) - x, Math.ceil(b.b * canvas.height) - y);
    }

    const image = await out.embedJpg(await (await canvasToBlob(canvas, "image/jpeg", 0.9)).arrayBuffer());
    canvas.width = canvas.height = 0;
    out.addPage([size.width, size.height]).drawImage(image, { x: 0, y: 0, width: size.width, height: size.height });
  }

  return pdfBlob(await out.save());
}
