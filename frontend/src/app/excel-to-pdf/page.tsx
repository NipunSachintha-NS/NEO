import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import ExcelToPdf from "@/components/ExcelToPdf";

export const metadata: Metadata = {
  title: "Excel to PDF - NeoConvert",
};

export default function ExcelToPdfPage() {
  return (
    <>
      <Navbar />
      <ExcelToPdf />
    </>
  );
}
