import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import PdfToJpg from "@/components/PdfToJpg";

export const metadata: Metadata = {
  title: "PDF to JPG - NeoConvert",
};

export default function PdfToJpgPage() {
  return (
    <>
      <Navbar />
      <PdfToJpg />
    </>
  );
}
