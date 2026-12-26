import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import WatermarkPdf from "@/components/WatermarkPdf";

export const metadata: Metadata = {
  title: "Add Watermark - NeoConvert",
};

export default function WatermarkPdfPage() {
  return (
    <>
      <Navbar />
      <WatermarkPdf />
    </>
  );
}
