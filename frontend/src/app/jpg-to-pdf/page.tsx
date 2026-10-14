import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import JpgToPdf from "@/components/JpgToPdf";

export const metadata: Metadata = {
  title: "JPG to PDF - NeoConvert",
};

export default function JpgToPdfPage() {
  return (
    <>
      <Navbar />
      <JpgToPdf />
    </>
  );
}
