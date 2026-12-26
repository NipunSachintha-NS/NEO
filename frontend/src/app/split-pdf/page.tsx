import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import SplitPdf from "@/components/SplitPdf";

export const metadata: Metadata = {
  title: "Split PDF - NeoConvert",
};

export default function SplitPdfPage() {
  return (
    <>
      <Navbar />
      <SplitPdf />
    </>
  );
}
