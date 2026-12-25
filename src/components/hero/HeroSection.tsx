"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Clock, Compass, IndianRupee, Nfc } from "lucide-react";
import { trackStudioEvent } from "@/lib/analytics";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface SpecPill {
  readonly label: string;
  readonly icon: "clock" | "inr" | "compass";
}

const HERO_SPEC_PILLS: readonly SpecPill[] = [
  { label: "24-48h Turnaround", icon: "clock" },
  { label: "From ₹499", icon: "inr" },
  { label: "Custom Engineered", icon: "compass" },
] as const;

function renderPillIcon(icon: SpecPill["icon"]) {
  if (icon === "clock") {
    return <Clock className="h-3.5 w-3.5 shrink-0 text-solar" aria-hidden="true" />;
  }
  if (icon === "inr") {
    return <IndianRupee className="h-3.5 w-3.5 shrink-0 text-solar" aria-hidden="true" />;
  }
  return <Compass className="h-3.5 w-3.5 shrink-0 text-solar" aria-hidden="true" />;
}

export function HeroSection() {
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollStateRef, reducedMotion, scrollToTarget } = useStudioRuntime();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroContentY = useTransform(scrollYProgress, [0, 1], [0, -48]);
  const heroContentOpacity = useTransform(scrollYProgress, [0, 0.78, 1], [1, 0.45, 0.12]);

  useGSAP(
    () => {
      if (!heroRef.current) return;

      ScrollTrigger.create({
        id: "hero-weight",
        trigger: heroRef.current,
        start: "top top",
        end: "bottom top",
        scrub: true,
        onUpdate: (self) => {
          scrollStateRef.current.heroWeight = Math.max(0, Math.min(1, 1 - self.progress));
        },
        onEnter: () => {
          scrollStateRef.current.heroWeight = 1;
        },
        onLeave: () => {
          scrollStateRef.current.heroWeight = 0;
        },
      });
    },
    { scope: heroRef },
  );

  const handlePrimaryCta = () => {
    trackStudioEvent("nav_cta_click", { cta_location: "hero_primary" });
    scrollToTarget("#studio-map");
  };

  const handleSecondaryCta = () => {
    trackStudioEvent("nav_cta_click", { cta_location: "hero_secondary" });
    scrollToTarget("#selected-work");
  };

  return (
    <section
      id="hero"
      ref={heroRef}
      className="relative z-20 min-h-[92vh] md:min-h-screen flex items-center pt-16 pb-8 md:pt-24 md:pb-10 pointer-events-none"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-10">
          {/* Left column (bottom on mobile when 3D is live so upper 3D card has zero collision) */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.65, ease: [0.16, 1, 0.3, 1] }}
            style={
              reducedMotion
                ? undefined
                : { y: heroContentY, opacity: heroContentOpacity }
            }
            className={`w-full md:w-[54%] pointer-events-auto ${
              reducedMotion ? "order-1" : "order-2 md:order-1"
            }`}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/45 backdrop-blur-xl px-3.5 py-1.5 mb-3.5 md:mb-4 shadow-xs">
              <span
                className="inline-block h-2 w-2 rounded-full bg-solar"
                aria-hidden="true"
              />
              <span className="whitespace-nowrap font-mono text-[10px] sm:text-xs uppercase tracking-[0.11em] sm:tracking-[0.16em] text-graphite">
                SURYAJYOTI.DIGITAL // GAYA &rarr; GLOBAL
              </span>
            </div>

            <h1 className="font-display font-semibold text-[clamp(1.9rem,4.05vw,3.6rem)] leading-[1.05] tracking-[-0.03em] text-balance text-graphite mb-3 md:mb-4">
              Digital Hardware, Web Systems &amp; Local Growth Built to Convert.
            </h1>

            <p className="max-w-xl text-sm sm:text-base leading-relaxed text-slate-text mb-5 md:mb-6">
              From Gaya, Bihar to modern businesses across India — we engineer fast websites,
              contactless QR digital menus, tap-to-share NFC smart cards, print-ready identity,
              and Google Maps authority.
            </p>

            <div className="flex flex-wrap items-center gap-3 mb-4 md:mb-5">
              <button
                type="button"
                onClick={handlePrimaryCta}
                data-cursor-label="BUILD"
                className="soft-pill-btn prismatic-border-hover inline-flex min-h-[48px] items-center gap-2.5 bg-graphite px-6 py-3 text-sm sm:text-base font-semibold text-pearl shadow-[0_14px_30px_-10px_rgba(17,19,24,0.45)] hover:bg-graphite/95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
              >
                <span>Build Your Project</span>
                <ArrowRight className="h-4 w-4 text-solar" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleSecondaryCta}
                data-cursor-label="WORK"
                className="soft-pill-btn prismatic-border-hover glass-surface inline-flex min-h-[48px] items-center gap-2 px-6 py-3 text-sm sm:text-base font-semibold text-graphite shadow-xs hover:bg-white/75 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
              >
                <span>View Work</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {HERO_SPEC_PILLS.map((pill) => (
                <span
                  key={pill.label}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/55 bg-white/45 backdrop-blur-xl px-3 py-1.5 font-mono tabular-nums text-xs text-graphite shadow-2xs"
                >
                  {renderPillIcon(pill.icon)}
                  <span>{pill.label}</span>
                </span>
              ))}
            </div>
          </motion.div>

          {/* Right column (upper stage on mobile when 3D is live, right half on desktop) */}
          <div
            className={`w-full md:w-[46%] flex flex-col items-center justify-center ${
              reducedMotion ? "order-2" : "order-1 md:order-2"
            }`}
          >
            {reducedMotion ? (
              <div className="pointer-events-auto w-full max-w-[390px]">
                <div className="rounded-2xl border border-graphite/15 bg-graphite p-2.5 shadow-xl transition-transform duration-300 ease-out hover:-translate-y-1 hover:-rotate-1 prismatic-border-hover">
                  <Image
                    src="/textures/nfc-card-front.webp"
                    alt="Suryajyoti Digitals matte-graphite tap-to-share NFC smart card preview"
                    width={1200}
                    height={756}
                    priority
                    sizes="(max-width: 768px) 92vw, 390px"
                    className="w-full h-auto rounded-xl object-cover"
                  />
                </div>
                <div className="mt-3 flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-text">
                  <Nfc className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                  <span>2D Hardware Preview // CR80 NFC Smart Card</span>
                </div>
              </div>
            ) : (
              <div className="min-h-[34dvh] sm:min-h-[36dvh] md:min-h-[440px] w-full flex flex-col items-center justify-end pointer-events-none">
                <div className="hidden md:inline-flex glass-surface items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-text shadow-xs">
                  <Nfc className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                  <span>Interactive 3D NFC Hardware // Move Pointer to Tilt</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
