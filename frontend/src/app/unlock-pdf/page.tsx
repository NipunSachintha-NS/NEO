import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import UnlockPdf from "@/components/UnlockPdf";

export const metadata: Metadata = {
  title: "Unlock PDF - NeoConvert",
};

export default function UnlockPdfPage() {
  return (
    <>
      <Navbar />
      <UnlockPdf />
    </>
  );
}
