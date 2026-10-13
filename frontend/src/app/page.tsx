import ExploreTools from "@/components/ExploreTools";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import Navbar from "@/components/Navbar";
import PremiumBanner from "@/components/PremiumBanner";
import ToolCategories from "@/components/ToolCategories";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <ToolCategories />
        <ExploreTools />
        <PremiumBanner />
      </main>
      <Footer />
    </>
  );
}
