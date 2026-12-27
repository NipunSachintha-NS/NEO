// Helpers shared by the PDF tool pages.

export const isPdf = (f: File) =>
  f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");

export const baseName = (name: string) => name.replace(/\.[^.]+$/, "");

export const pdfBlob = (bytes: Uint8Array) =>
  new Blob([bytes as BlobPart], { type: "application/pdf" });

/** An error whose message is safe to show to the user as-is. */
export class UserError extends Error {}

export const userMessage = (err: unknown, fallback: string) =>
  err instanceof UserError ? err.message : fallback;

export function canvasToBlob(canvas: HTMLCanvasElement, type = "image/jpeg", quality = 0.92) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), type, quality),
  );
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * Parses page ranges such as "1-3, 5, 8-" into groups of 0-based page indices,
 * one group per comma-separated part. "8-" runs to the last page.
 * Throws a UserError describing the first problem found.
 */
export function parseRanges(text: string, total: number): number[][] {
  const parts = text
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) throw new UserError("Enter at least one page or range.");

  return parts.map((part) => {
    const m = /^(\d+)\s*(?:-\s*(\d*))?$/.exec(part);
    if (!m) throw new UserError(`"${part}" isn't a page or range like 2 or 3-5.`);
    const from = Number(m[1]);
    const to = m[2] === undefined ? from : m[2] === "" ? total : Number(m[2]);
    if (from < 1 || to > total || from > to) {
      throw new UserError(`"${part}" is outside pages 1-${total}.`);
    }
    return Array.from({ length: to - from + 1 }, (_, i) => from - 1 + i);
  });
}

/** Like parseRanges, but flattened into a set of 0-based page indices. */
export function parsePageSet(text: string, total: number): Set<number> {
  return new Set(parseRanges(text, total).flat());
}

/** Normalises a rotation in degrees to 0, 90, 180 or 270. */
export const normAngle = (deg: number) => (((Math.round(deg / 90) * 90) % 360) + 360) % 360;

/**
 * Maps a point on the page as displayed (origin bottom-left, after the page's
 * /Rotate) to the page's unrotated user space. W and H are the unrotated size.
 */
export function displayedToUnrotated(vx: number, vy: number, angle: number, W: number, H: number) {
  switch (angle) {
    case 90:
      return { x: W - vy, y: vx };
    case 180:
      return { x: W - vx, y: H - vy };
    case 270:
      return { x: vy, y: H - vx };
    default:
      return { x: vx, y: vy };
  }
}
