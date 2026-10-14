// Edits are stored in PDF points with the origin at the page's top-left, y pointing
// down. That matches how the editor draws them; export flips y for pdf-lib.

export type Pt = { x: number; y: number };

type Base = { id: string; page: number };

export type TextItem = Base & {
  type: "text";
  x: number;
  y: number;
  text: string;
  size: number;
  color: string;
};
export type DrawItem = Base & {
  type: "draw";
  points: Pt[];
  color: string;
  width: number;
};
export type RectItem = Base & {
  type: "rect";
  kind: "highlight" | "whiteout";
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
};
export type ImageItem = Base & {
  type: "image";
  x: number;
  y: number;
  w: number;
  h: number;
  src: string; // object URL used for display
  blob: Blob; // original file used for export
};

export type Item = TextItem | DrawItem | RectItem | ImageItem;

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
export type NewItem = DistributiveOmit<Item, "id" | "page">;

export type Tool = "select" | "text" | "draw" | "highlight" | "whiteout" | "image";

export const HIGHLIGHT_COLOR = "#fde047";

// Text is anchored by its top edge; the baseline sits this far below it.
export const BASELINE = 0.8;

export function moveItem(item: Item, dx: number, dy: number): Item {
  if (item.type === "draw") {
    return { ...item, points: item.points.map((p) => ({ x: p.x + dx, y: p.y + dy })) };
  }
  return { ...item, x: item.x + dx, y: item.y + dy };
}

export function bbox(item: Item): { x: number; y: number; w: number; h: number } {
  switch (item.type) {
    case "text":
      return { x: item.x, y: item.y, w: Math.max(10, item.text.length * item.size * 0.55), h: item.size * 1.3 };
    case "draw": {
      const xs = item.points.map((p) => p.x);
      const ys = item.points.map((p) => p.y);
      const pad = item.width / 2;
      const x = Math.min(...xs) - pad;
      const y = Math.min(...ys) - pad;
      return { x, y, w: Math.max(...xs) - x + pad, h: Math.max(...ys) - y + pad };
    }
    default:
      return { x: item.x, y: item.y, w: item.w, h: item.h };
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

async function canvasToPng(canvas: HTMLCanvasElement): Promise<ArrayBuffer> {
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"),
  );
  return blob.arrayBuffer();
}

// Standard PDF fonts only cover Latin text, so other scripts are drawn as an image.
async function rasterizeText(text: string, size: number, color: string) {
  const scale = 3;
  const font = `${size * scale}px Helvetica, Arial, sans-serif`;
  const measure = document.createElement("canvas").getContext("2d")!;
  measure.font = font;
  const width = Math.ceil(measure.measureText(text).width) + 2;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.ceil(size * 1.3 * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, 0, size * BASELINE * scale);
  return { png: await canvasToPng(canvas), w: width / scale, h: canvas.height / scale };
}

// Re-encode any image through a canvas: normalises format, EXIF rotation and alpha.
async function imageToPng(blob: Blob): Promise<ArrayBuffer> {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  bitmap.close();
  const png = await canvasToPng(canvas);
  canvas.width = canvas.height = 0;
  return png;
}

export async function exportEditedPdf(file: File, items: Item[]): Promise<Blob> {
  const { PDFDocument, StandardFonts, rgb, BlendMode, LineCapStyle } =
    await import("pdf-lib");
  const doc = await PDFDocument.load(await file.arrayBuffer());
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const images = new Map<Blob, Awaited<ReturnType<typeof doc.embedPng>>>();

  const color = (hex: string) => {
    const [r, g, b] = hexToRgb(hex);
    return rgb(r, g, b);
  };

  for (const it of items) {
    const page = pages[it.page];
    const H = page.getHeight();

    if (it.type === "text") {
      const baseline = H - (it.y + it.size * BASELINE);
      try {
        font.encodeText(it.text); // throws if a character isn't in the font
        page.drawText(it.text, { x: it.x, y: baseline, size: it.size, font, color: color(it.color) });
      } catch {
        const r = await rasterizeText(it.text, it.size, it.color);
        const img = await doc.embedPng(r.png);
        page.drawImage(img, { x: it.x, y: H - it.y - r.h, width: r.w, height: r.h });
      }
    } else if (it.type === "draw") {
      const pts = it.points.length === 1 ? [it.points[0], { x: it.points[0].x + 0.1, y: it.points[0].y }] : it.points;
      const path = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
      // drawSvgPath puts the SVG origin at (x, y); y points down, so start at page top.
      page.drawSvgPath(path, {
        x: 0,
        y: H,
        borderColor: color(it.color),
        borderWidth: it.width,
        borderLineCap: LineCapStyle.Round,
      });
    } else if (it.type === "rect") {
      page.drawRectangle({
        x: it.x,
        y: H - it.y - it.h,
        width: it.w,
        height: it.h,
        color: color(it.kind === "whiteout" ? "#ffffff" : it.color),
        // Multiply keeps the text under a highlight readable.
        blendMode: it.kind === "highlight" ? BlendMode.Multiply : BlendMode.Normal,
      });
    } else {
      let img = images.get(it.blob);
      if (!img) {
        img = await doc.embedPng(await imageToPng(it.blob));
        images.set(it.blob, img);
      }
      page.drawImage(img, { x: it.x, y: H - it.y - it.h, width: it.w, height: it.h });
    }
  }

  return new Blob([(await doc.save()) as BlobPart], { type: "application/pdf" });
}
