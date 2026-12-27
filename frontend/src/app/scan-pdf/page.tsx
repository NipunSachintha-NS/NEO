import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import ScanPdf from "@/components/ScanPdf";

export const metadata: Metadata = {
  title: "Scan to PDF - NeoConvert",
};

export default function ScanPdfPage() {
  return (
    <>
      <Navbar />
      <ScanPdf />
    </>
  );
}
