import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import RotatePdf from "@/components/RotatePdf";

export const metadata: Metadata = {
  title: "Rotate PDF - NeoConvert",
};

export default function RotatePdfPage() {
  return (
    <>
      <Navbar />
      <RotatePdf />
    </>
  );
}
