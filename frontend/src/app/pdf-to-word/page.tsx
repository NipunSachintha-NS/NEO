import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import PdfToWord from "@/components/PdfToWord";

export const metadata: Metadata = {
  title: "PDF to Word - NeoConvert",
};

export default function PdfToWordPage() {
  return (
    <>
      <Navbar />
      <PdfToWord />
    </>
  );
}
