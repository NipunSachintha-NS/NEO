"use client";

import FileConverter from "./FileConverter";

const isImage = (f: File) =>
  /^image\/(jpeg|png)$/.test(f.type) || /\.(jpe?g|png)$/i.test(f.name);

// Keep embedded images to a sane size; phone photos are often 4000px+.
const MAX_IMAGE_PX = 4096;
// PDF page size in points for an image shown at 96dpi.
const PX_TO_PT = 0.75;
const MAX_PAGE_PT = 14400; // PDF page size limit

async function imagesToPdf(files: File[]): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();

  for (const file of files) {
    // createImageBitmap applies EXIF orientation, so phone photos come out upright.
    const bitmap = await createImageBitmap(file);
    const shrink = Math.min(1, MAX_IMAGE_PX / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * shrink);
    canvas.height = Math.round(bitmap.height * shrink);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff"; // JPEG has no transparency (PNGs may)
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const jpeg = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/jpeg", 0.92),
    );
    const image = await doc.embedJpg(await jpeg.arrayBuffer());

    const fit = Math.min(1, MAX_PAGE_PT / (Math.max(bitmap.width, bitmap.height) * PX_TO_PT));
    const width = bitmap.width * PX_TO_PT * fit;
    const height = bitmap.height * PX_TO_PT * fit;
    bitmap.close();
    canvas.width = canvas.height = 0;

    doc.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
  }

  return new Blob([(await doc.save()) as BlobPart], { type: "application/pdf" });
}

export default function JpgToPdf() {
  return (
    <FileConverter
      title="JPG to PDF"
      selectLabel="Select images"
      hint="Choose JPG or PNG images to combine into a PDF"
      accept="image/jpeg,image/png,.jpg,.jpeg,.png"
      isValid={isImage}
      invalidMessage="Only JPG and PNG images are supported."
      addLabel="Add more images"
      actionLabel="Convert to PDF"
      panelHint="To change the order of your images, drag and drop them as you want."
      convertAll={imagesToPdf}
      combinedName="images.pdf"
      resultTitle="Images have been converted!"
      resultButtonLabel="Download PDF"
      errorMessage={() =>
        "Could not convert these images. Make sure they are valid JPG or PNG files."
      }
    />
  );
}
