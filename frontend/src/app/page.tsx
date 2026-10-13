import ExploreTools from "@/components/ExploreTools";
import Hero from "@/components/Hero";
import Navbar from "@/components/Navbar";
import ToolCategories from "@/components/ToolCategories";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <ToolCategories />
        <ExploreTools />
      </main>
    </>
  );
}
