import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import RedactPdf from "@/components/RedactPdf";

export const metadata: Metadata = {
  title: "Redact PDF - NeoConvert",
};

export default function RedactPdfPage() {
  return (
    <>
      <Navbar />
      <RedactPdf />
    </>
  );
}
