import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import AddPageNumbers from "@/components/AddPageNumbers";

export const metadata: Metadata = {
  title: "Add Page Numbers - NeoConvert",
};

export default function AddPageNumbersPage() {
  return (
    <>
      <Navbar />
      <AddPageNumbers />
    </>
  );
}
