import { StudioRuntimeProvider } from "@/components/motion/StudioRuntimeProvider";
import { StudioSiteProvider } from "@/components/studio/StudioSiteContext";
import { ScrollAtmosphere } from "@/components/motion/ScrollAtmosphere";
import { CustomCursor } from "@/components/motion/CustomCursor";
import { DynamicStudioCanvas } from "@/components/3d/DynamicStudioCanvas";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { HeroSection } from "@/components/hero/HeroSection";
import { ScrollShowcase } from "@/components/services/ScrollShowcase";
import { ServiceInfoModal } from "@/components/services/ServiceInfoModal";
import { StudioConfiguratorSection } from "@/components/configurator/StudioConfiguratorSection";
import { VideoGrid } from "@/components/portfolio/VideoGrid";
import { FollowUpPopup } from "@/components/contact/FollowUpPopup";

export default function HomePage() {
  return (
    <StudioRuntimeProvider>
      <StudioSiteProvider>
        <div className="relative min-h-screen text-graphite flex flex-col">
          {/* Fixed Apple "Discover what's inside" luminous iridescent pearl backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 bg-apple-discover"
          />
          <ScrollAtmosphere />
          <Navbar />
          <DynamicStudioCanvas />

          <main className="relative z-20 flex-1">
            <HeroSection />
            <ScrollShowcase />
            <StudioConfiguratorSection />
            <VideoGrid />
          </main>

          <Footer />
          <ServiceInfoModal />
          <FollowUpPopup />
          <CustomCursor />
        </div>
      </StudioSiteProvider>
    </StudioRuntimeProvider>
  );
}
