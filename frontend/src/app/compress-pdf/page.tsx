import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import CompressPdf from "@/components/CompressPdf";

export const metadata: Metadata = {
  title: "Compress PDF - NeoConvert",
};

export default function CompressPdfPage() {
  return (
    <>
      <Navbar />
      <CompressPdf />
    </>
  );
}
