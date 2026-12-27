"use client";

import { useState } from "react";
import { UserError, baseName, isPdf, pdfBlob, userMessage } from "@/lib/pdfTools";
import FileConverter from "./FileConverter";
import { field } from "./ToolShell";

async function unlockPdf(file: File, password: string): Promise<Blob> {
  // The upstream pdf-lib can't decrypt; this maintained fork can.
  const { PDFDocument, PDFInvalidObject, PDFName, PDFRawStream, PDFRef } = await import("@cantoo/pdf-lib");
  const bytes = new Uint8Array(await file.arrayBuffer());

  const probe = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  if (!probe.isEncrypted) throw new UserError(`${file.name} isn't password-protected.`);

  let doc;
  try {
    doc = await PDFDocument.load(bytes, { password, updateMetadata: false });
  } catch (err) {
    console.warn("Decryption failed:", err);
    throw new UserError(
      password ? `Wrong password for ${file.name}.` : `${file.name} needs its password to unlock.`,
    );
  }
  // The decrypted document still carries the old encryption settings and the
  // original cross-reference stream that points at them (kept as raw bytes, since
  // it can't be parsed once decrypted). Left in, tolerant readers that scan the
  // whole file would still think it's encrypted, so remove both.
  const { context } = doc;
  const decoder = new TextDecoder("latin1");
  const stale = context
    .enumerateIndirectObjects()
    .filter(([, obj]) => {
      if (obj instanceof PDFRawStream) return obj.dict.get(PDFName.of("Type")) === PDFName.of("XRef");
      if (obj instanceof PDFInvalidObject) {
        const raw = new Uint8Array(obj.sizeInBytes());
        obj.copyBytesInto(raw, 0);
        return /\/Type\s*\/XRef/.test(decoder.decode(raw));
      }
      return false;
    })
    .map(([ref]) => ref);
  const encrypt = probe.context.trailerInfo.Encrypt;
  if (encrypt instanceof PDFRef) stale.push(encrypt);
  stale.forEach((ref) => context.delete(ref));
  context.trailerInfo.Encrypt = undefined;
  return pdfBlob(await doc.save());
}

export default function UnlockPdf() {
  const [password, setPassword] = useState("");

  const options = (
    <label className="block text-sm text-white">
      Password
      <input
        type="password"
        autoComplete="off"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={`${field} mt-2`}
      />
      <span className="mt-2 block text-xs leading-5 text-white/80">
        Leave empty for PDFs that open without a password but block printing, copying or
        editing.
      </span>
    </label>
  );

  return (
    <FileConverter
      title="Unlock PDF"
      selectLabel="Select PDF files"
      hint="Choose password-protected PDFs"
      accept="application/pdf,.pdf"
      isValid={isPdf}
      invalidMessage="Only PDF files are supported."
      addLabel="Add more PDF files"
      actionLabel="Unlock PDF"
      panelHint="Removes the password and restrictions from PDFs you have the right to open."
      panelContent={options}
      convert={(file) => unlockPdf(file, password)}
      outputName={(file) => baseName(file.name) + "-unlocked.pdf"}
      resultTitle="PDF has been unlocked!"
      resultButtonLabel="Download unlocked PDF"
      errorMessage={(err) => userMessage(err, "Could not unlock these files. Make sure none are corrupted.")}
    />
  );
}
