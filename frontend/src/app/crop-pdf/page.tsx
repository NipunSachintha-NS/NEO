import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import CropPdf from "@/components/CropPdf";

export const metadata: Metadata = {
  title: "Crop PDF - NeoConvert",
};

export default function CropPdfPage() {
  return (
    <>
      <Navbar />
      <CropPdf />
    </>
  );
}
