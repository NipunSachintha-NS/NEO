import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import OcrPdf from "@/components/OcrPdf";

export const metadata: Metadata = {
  title: "OCR PDF - NeoConvert",
};

export default function OcrPdfPage() {
  return (
    <>
      <Navbar />
      <OcrPdf />
    </>
  );
}
