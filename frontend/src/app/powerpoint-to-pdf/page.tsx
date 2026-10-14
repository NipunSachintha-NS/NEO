import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import PowerPointToPdf from "@/components/PowerPointToPdf";

export const metadata: Metadata = {
  title: "PowerPoint to PDF - NeoConvert",
};

export default function PowerPointToPdfPage() {
  return (
    <>
      <Navbar />
      <PowerPointToPdf />
    </>
  );
}
