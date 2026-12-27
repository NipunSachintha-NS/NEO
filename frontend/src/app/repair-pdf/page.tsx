import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import RepairPdf from "@/components/RepairPdf";

export const metadata: Metadata = {
  title: "Repair PDF - NeoConvert",
};

export default function RepairPdfPage() {
  return (
    <>
      <Navbar />
      <RepairPdf />
    </>
  );
}
