import { StudioRuntimeProvider } from "@/components/motion/StudioRuntimeProvider";
import { DynamicStudioCanvas } from "@/components/3d/DynamicStudioCanvas";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { HeroSection } from "@/components/hero/HeroSection";
import { ScrollShowcase } from "@/components/services/ScrollShowcase";
import { StudioConfiguratorSection } from "@/components/configurator/StudioConfiguratorSection";
import { VideoGrid } from "@/components/portfolio/VideoGrid";

export default function HomePage() {
  return (
    <StudioRuntimeProvider>
      <div className="relative min-h-screen bg-pearl text-graphite flex flex-col">
        <Navbar />
        <DynamicStudioCanvas />

        <main className="relative z-20 flex-1">
          <HeroSection />
          <ScrollShowcase />
          <StudioConfiguratorSection />
          <VideoGrid />
        </main>

        <Footer />
      </div>
    </StudioRuntimeProvider>
  );
}
