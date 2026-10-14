import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import MergePdf from "@/components/MergePdf";

export const metadata: Metadata = {
  title: "Merge PDF - NeoConvert",
};

export default function MergePdfPage() {
  return (
    <>
      <Navbar />
      <MergePdf />
    </>
  );
}
