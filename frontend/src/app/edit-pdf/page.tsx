import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import EditPdf from "@/components/EditPdf";

export const metadata: Metadata = {
  title: "Edit PDF - NeoConvert",
};

export default function EditPdfPage() {
  return (
    <>
      <Navbar />
      <EditPdf />
    </>
  );
}
