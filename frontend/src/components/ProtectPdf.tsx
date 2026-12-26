"use client";

import { useState } from "react";
import { UserError, baseName, isPdf, pdfBlob, userMessage } from "@/lib/pdfTools";
import FileConverter from "./FileConverter";
import { field } from "./ToolShell";

type Allow = { printing: boolean; copying: boolean; editing: boolean };

const ALLOW_LABELS: Record<keyof Allow, string> = {
  printing: "Allow printing",
  copying: "Allow copying text and images",
  editing: "Allow editing and commenting",
};

function randomPassword() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function protectPdf(file: File, password: string, allow: Allow): Promise<Blob> {
  const { PDFDocument } = await import("@cantoo/pdf-lib");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  if (doc.isEncrypted) {
    throw new UserError(`${file.name} already has a password. Unlock it first to change it.`);
  }

  doc.encrypt({
    userPassword: password,
    // A separate, random owner password, so the restrictions can't be lifted
    // just by opening the file with the password you share.
    ownerPassword: randomPassword(),
    permissions: {
      printing: allow.printing ? "highResolution" : false,
      copying: allow.copying,
      contentAccessibility: true,
      modifying: allow.editing,
      annotating: allow.editing,
      fillingForms: allow.editing,
      documentAssembly: allow.editing,
    },
  });
  return pdfBlob(await doc.save());
}

export default function ProtectPdf() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [allow, setAllow] = useState<Allow>({ printing: true, copying: true, editing: true });

  const mismatch = confirm.length > 0 && confirm !== password;

  const options = (
    <>
      <label className="block text-sm text-white">
        Password
        <input
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={`${field} mt-2`}
        />
      </label>
      <label className="block text-sm text-white">
        Repeat password
        <input
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className={`${field} mt-2`}
        />
        {mismatch && <span className="mt-2 block text-xs text-red-300">Passwords don&apos;t match.</span>}
      </label>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm text-white">After opening, people can:</legend>
        {(Object.keys(ALLOW_LABELS) as (keyof Allow)[]).map((key) => (
          <label key={key} className="flex items-center gap-2 text-sm text-white">
            <input
              type="checkbox"
              checked={allow[key]}
              onChange={(e) => setAllow((prev) => ({ ...prev, [key]: e.target.checked }))}
              className="h-4 w-4 accent-[#22c32a]"
            />
            {ALLOW_LABELS[key]}
          </label>
        ))}
      </fieldset>
      <p className="text-xs leading-5 text-white/80">
        Keep the password safe: there&apos;s no way to open the file without it.
      </p>
    </>
  );

  return (
    <FileConverter
      title="Protect PDF"
      selectLabel="Select PDF files"
      hint="Choose PDFs to protect with a password"
      accept="application/pdf,.pdf"
      isValid={isPdf}
      invalidMessage="Only PDF files are supported."
      addLabel="Add more PDF files"
      actionLabel="Protect PDF"
      panelHint="Encrypts your PDFs with AES-256 so only people with the password can open them."
      panelContent={options}
      convert={async (file) => {
        if (!password) throw new UserError("Enter a password.");
        if (password !== confirm) throw new UserError("Passwords don't match.");
        return protectPdf(file, password, allow);
      }}
      outputName={(file) => baseName(file.name) + "-protected.pdf"}
      resultTitle="PDF has been protected!"
      resultButtonLabel="Download protected PDF"
      errorMessage={(err) => userMessage(err, "Could not protect these files. Make sure none are corrupted.")}
    />
  );
}
