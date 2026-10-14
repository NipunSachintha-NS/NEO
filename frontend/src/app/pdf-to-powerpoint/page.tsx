import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import PdfToPowerPoint from "@/components/PdfToPowerPoint";

export const metadata: Metadata = {
  title: "PDF to PowerPoint - NeoConvert",
};

export default function PdfToPowerPointPage() {
  return (
    <>
      <Navbar />
      <PdfToPowerPoint />
    </>
  );
}
