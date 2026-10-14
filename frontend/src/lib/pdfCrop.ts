// A crop is the area to keep, as fractions (0..1) of the page *as displayed*:
// l/r measured from the left edge, t/b measured from the top edge.
export type Crop = { l: number; t: number; r: number; b: number };

export const MIN_CROP = 0.03; // smallest allowed side, as a fraction of the page

export function clampCrop(c: Crop): Crop {
  const l = Math.min(Math.max(c.l, 0), 1 - MIN_CROP);
  const t = Math.min(Math.max(c.t, 0), 1 - MIN_CROP);
  const r = Math.min(Math.max(c.r, l + MIN_CROP), 1);
  const b = Math.min(Math.max(c.b, t + MIN_CROP), 1);
  return { l, t, r, b };
}

// Maps a displayed-page crop onto the page's unrotated space (PDF user space, origin
// bottom-left), as offsets from the page box's corner. W and H are the unrotated size.
export function toUnrotated(c: Crop, angle: number, W: number, H: number) {
  switch (angle) {
    case 90:
      return { x0: c.t * W, x1: c.b * W, y0: c.l * H, y1: c.r * H };
    case 180:
      return { x0: W - c.r * W, x1: W - c.l * W, y0: c.t * H, y1: c.b * H };
    case 270:
      return { x0: (1 - c.b) * W, x1: (1 - c.t) * W, y0: H - c.r * H, y1: H - c.l * H };
    default:
      return { x0: c.l * W, x1: c.r * W, y0: (1 - c.b) * H, y1: (1 - c.t) * H };
  }
}

// Sets each cropped page's visible area. The cropped-away content stays in the file
// (as in any viewer-level crop), it just isn't shown.
export async function exportCropped(file: File, crops: (Crop | null)[]): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.load(await file.arrayBuffer());

  doc.getPages().forEach((page, i) => {
    const crop = crops[i];
    if (!crop) return;
    // The editor shows the page as viewers do (its crop box if any), so measure from that.
    const box = page.getCropBox();
    const angle = ((page.getRotation().angle % 360) + 360) % 360;
    const u = toUnrotated(crop, angle, box.width, box.height);
    const x = box.x + u.x0;
    const y = box.y + u.y0;
    const w = u.x1 - u.x0;
    const h = u.y1 - u.y0;
    page.setCropBox(x, y, w, h);
    page.setMediaBox(x, y, w, h);
  });

  return new Blob([(await doc.save()) as BlobPart], { type: "application/pdf" });
}
