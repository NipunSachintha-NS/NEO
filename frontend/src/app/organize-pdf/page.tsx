import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import OrganizePdf from "@/components/OrganizePdf";

export const metadata: Metadata = {
  title: "Organize PDF - NeoConvert",
};

export default function OrganizePdfPage() {
  return (
    <>
      <Navbar />
      <OrganizePdf />
    </>
  );
}
