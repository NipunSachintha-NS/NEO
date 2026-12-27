import type { PDFDict, PDFObject, PDFRawStream as RawStream } from "pdf-lib";
import { canvasToBlob, pdfBlob } from "./pdfTools";

export type Level = "low" | "recommended" | "extreme";

export const LEVELS: Record<Level, { label: string; description: string; maxPx: number; quality: number }> = {
  low: { label: "Less compression", description: "High quality, smaller saving", maxPx: 2400, quality: 0.8 },
  recommended: { label: "Recommended", description: "Good quality, good saving", maxPx: 1600, quality: 0.65 },
  extreme: { label: "Extreme compression", description: "Lower quality, biggest saving", maxPx: 1000, quality: 0.45 },
};

type Lib = typeof import("pdf-lib");

/** Number of colour components for colour spaces we can safely re-encode, else null. */
function components(lib: Lib, cs: PDFObject | undefined, dict: PDFDict): 1 | 3 | null {
  const { PDFName, PDFArray, PDFNumber, PDFRawStream } = lib;
  if (cs === PDFName.of("DeviceRGB")) return 3;
  if (cs === PDFName.of("DeviceGray")) return 1;
  if (cs instanceof PDFArray && cs.get(0) === PDFName.of("ICCBased")) {
    const profile = dict.context.lookup(cs.get(1));
    const n = profile instanceof PDFRawStream ? profile.dict.lookup(PDFName.of("N")) : undefined;
    if (n instanceof PDFNumber && (n.asNumber() === 3 || n.asNumber() === 1)) return n.asNumber() as 1 | 3;
  }
  return null;
}

/** Decodes an image XObject into a bitmap, or returns null if it's a kind we leave alone. */
async function decodeImage(lib: Lib, stream: RawStream, maxPx: number): Promise<ImageBitmap | null> {
  const { PDFName, PDFNumber, PDFArray, decodePDFRawStream } = lib;
  const dict = stream.dict;
  const get = (key: string) => dict.lookup(PDFName.of(key));

  const width = get("Width");
  const height = get("Height");
  if (!(width instanceof PDFNumber) || !(height instanceof PDFNumber)) return null;
  const w = width.asNumber();
  const h = height.asNumber();
  if (w * h < 200 * 200) return null; // too small to be worth it

  // Masks, inverted images and exotic colour spaces would render wrongly as a plain JPEG.
  if (get("ImageMask") || get("Decode") || get("Mask") instanceof PDFArray) return null;
  const comps = components(lib, get("ColorSpace"), dict);
  if (!comps) return null;

  let filter = get("Filter");
  if (filter instanceof PDFArray && filter.size() === 1) filter = filter.get(0);

  const shrink = Math.min(1, maxPx / Math.max(w, h));
  const resize = { resizeWidth: Math.max(1, Math.round(w * shrink)), resizeHeight: Math.max(1, Math.round(h * shrink)), resizeQuality: "high" as const };

  if (filter === PDFName.of("DCTDecode")) {
    return createImageBitmap(new Blob([stream.contents as BlobPart], { type: "image/jpeg" }), resize);
  }

  if (filter === PDFName.of("FlateDecode") && !get("DecodeParms")) {
    const bpc = get("BitsPerComponent");
    if (!(bpc instanceof PDFNumber) || bpc.asNumber() !== 8) return null;
    const raw = decodePDFRawStream(stream).decode();
    if (raw.length < w * h * comps) return null;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let i = 0, j = 0; i < w * h; i++, j += comps) {
      rgba[i * 4] = raw[j];
      rgba[i * 4 + 1] = raw[j + (comps === 3 ? 1 : 0)];
      rgba[i * 4 + 2] = raw[j + (comps === 3 ? 2 : 0)];
      rgba[i * 4 + 3] = 255;
    }
    return createImageBitmap(new ImageData(rgba, w, h), resize);
  }

  return null;
}

/**
 * Shrinks a PDF by downscaling and re-encoding its photos as JPEG, then saving with
 * compressed object streams. Text and vector graphics are untouched. Returns the
 * original file if nothing got smaller.
 */
export async function compressPdf(file: File, level: Level): Promise<Blob> {
  const lib = await import("pdf-lib");
  const { PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFDict } = lib;
  const { maxPx, quality } = LEVELS[level];
  const original = new Uint8Array(await file.arrayBuffer());
  const doc = await PDFDocument.load(original, { updateMetadata: false });
  const context = doc.context;

  // Soft masks must stay single-channel images, so leave them as they are.
  const masks = new Set<string>();
  for (const [, obj] of context.enumerateIndirectObjects()) {
    const dict = obj instanceof PDFDict ? obj : obj instanceof PDFRawStream ? obj.dict : null;
    const smask = dict?.get(PDFName.of("SMask"));
    if (smask) masks.add(smask.toString());
  }

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;

  for (const [ref, obj] of context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream) || masks.has(ref.toString())) continue;
    if (obj.dict.lookup(PDFName.of("Subtype")) !== PDFName.of("Image")) continue;

    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await decodeImage(lib, obj, maxPx);
    } catch (err) {
      console.warn("Skipping an image that couldn't be decoded:", err);
    }
    if (!bitmap) continue;

    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    const jpeg = new Uint8Array(await (await canvasToBlob(canvas, "image/jpeg", quality)).arrayBuffer());
    if (jpeg.length >= obj.contents.length * 0.9) continue; // not worth replacing

    const dict = obj.dict.clone(context);
    dict.set(PDFName.of("Filter"), PDFName.of("DCTDecode"));
    dict.set(PDFName.of("Width"), PDFNumber.of(canvas.width));
    dict.set(PDFName.of("Height"), PDFNumber.of(canvas.height));
    dict.set(PDFName.of("ColorSpace"), PDFName.of("DeviceRGB"));
    dict.set(PDFName.of("BitsPerComponent"), PDFNumber.of(8));
    dict.delete(PDFName.of("DecodeParms"));
    context.assign(ref, PDFRawStream.of(dict, jpeg));
  }
  canvas.width = canvas.height = 0;

  const out = await doc.save({ useObjectStreams: true });
  return out.length < original.length ? pdfBlob(out) : new Blob([original as BlobPart], { type: "application/pdf" });
}
