import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import PdfToExcel from "@/components/PdfToExcel";

export const metadata: Metadata = {
  title: "PDF to Excel - NeoConvert",
};

export default function PdfToExcelPage() {
  return (
    <>
      <Navbar />
      <PdfToExcel />
    </>
  );
}
