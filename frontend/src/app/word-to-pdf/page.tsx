import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import WordToPdf from "@/components/WordToPdf";

export const metadata: Metadata = {
  title: "Word to PDF - NeoConvert",
};

export default function WordToPdfPage() {
  return (
    <>
      <Navbar />
      <WordToPdf />
    </>
  );
}
