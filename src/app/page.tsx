import dynamic from "next/dynamic";
import { StudioRuntimeProvider } from "@/components/motion/StudioRuntimeProvider";
import { StudioSiteProvider } from "@/components/studio/StudioSiteContext";
import { ScrollAtmosphere } from "@/components/motion/ScrollAtmosphere";
import { CustomCursor } from "@/components/motion/CustomCursor";
import { DynamicStudioCanvas } from "@/components/3d/DynamicStudioCanvas";
import { Navbar } from "@/components/navigation/Navbar";
import { HeroSection } from "@/components/hero/HeroSection";

function SectionSkeleton({ heightClass }: { heightClass: string }) {
  return (
    <div
      aria-hidden="true"
      className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 py-16 ${heightClass}`}
    >
      <div className="h-full w-full rounded-3xl border border-white/60 bg-white/30 animate-pulse" />
    </div>
  );
}

const ScrollShowcase = dynamic(
  () =>
    import("@/components/services/ScrollShowcase").then(
      (m) => m.ScrollShowcase,
    ),
  { loading: () => <SectionSkeleton heightClass="min-h-[60vh]" /> },
);

const StudioConfiguratorSection = dynamic(
  () =>
    import("@/components/configurator/StudioConfiguratorSection").then(
      (m) => m.StudioConfiguratorSection,
    ),
  { loading: () => <SectionSkeleton heightClass="min-h-[50vh]" /> },
);

const VideoGrid = dynamic(
  () => import("@/components/portfolio/VideoGrid").then((m) => m.VideoGrid),
  { loading: () => <SectionSkeleton heightClass="min-h-[60vh]" /> },
);

const Footer = dynamic(() =>
  import("@/components/navigation/Footer").then((m) => m.Footer),
);

const ServiceInfoModal = dynamic(() =>
  import("@/components/services/ServiceInfoModal").then(
    (m) => m.ServiceInfoModal,
  ),
);

const FollowUpPopup = dynamic(() =>
  import("@/components/contact/FollowUpPopup").then((m) => m.FollowUpPopup),
);

export default function HomePage() {
  return (
    <StudioRuntimeProvider>
      <StudioSiteProvider>
        <div className="relative min-h-screen text-graphite flex flex-col">
          {/* Fixed luminous iridescent pearl backdrop */}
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
