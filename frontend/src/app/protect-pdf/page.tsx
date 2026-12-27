import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import ProtectPdf from "@/components/ProtectPdf";

export const metadata: Metadata = {
  title: "Protect PDF - NeoConvert",
};

export default function ProtectPdfPage() {
  return (
    <>
      <Navbar />
      <ProtectPdf />
    </>
  );
}
