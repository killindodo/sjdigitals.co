"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import Image from "next/image";
import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import { ArrowUpRight, Menu, Sparkles, X } from "lucide-react";
import { BRAND_CONFIG } from "@/data/brand";
import { trackStudioEvent } from "@/lib/analytics";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";

interface NavLinkItem {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly sectionSelector: string;
}

const NAV_LINKS: readonly NavLinkItem[] = [
  {
    id: "showcase",
    label: "Showcase",
    href: "#showcase",
    sectionSelector: "#services-showroom",
  },
  {
    id: "packages",
    label: "Packages",
    href: "#studio-map",
    sectionSelector: "#studio-map",
  },
  {
    id: "selected-work",
    label: "Client Work",
    href: "#selected-work",
    sectionSelector: "#selected-work",
  },
] as const;

export function Navbar() {
  const { scrollToTarget, reducedMotion } = useStudioRuntime();
  const { scrollY } = useScroll();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeNavId, setActiveNavId] = useState<string>("");
  const mobileToggleRef = useRef<HTMLButtonElement | null>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement | null>(null);
  const wasMobileOpenRef = useRef(false);
  const skipFocusReturnRef = useRef(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const scrolledNow = latest > 36;
    setIsScrolled((prev) => (prev === scrolledNow ? prev : scrolledNow));
  });

  useEffect(() => {
    if (mobileOpen) {
      wasMobileOpenRef.current = true;
      skipFocusReturnRef.current = false;
      const timer = window.setTimeout(() => {
        firstMobileLinkRef.current?.focus();
      }, 20);
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          setMobileOpen(false);
        }
      };
      window.addEventListener("keydown", onKeyDown);
      return () => {
        window.clearTimeout(timer);
        window.removeEventListener("keydown", onKeyDown);
      };
    }
    if (wasMobileOpenRef.current) {
      wasMobileOpenRef.current = false;
      if (!skipFocusReturnRef.current) {
        mobileToggleRef.current?.focus();
      }
      skipFocusReturnRef.current = false;
    }
  }, [mobileOpen]);

  // Highlight active section pill dynamically as visitor scrolls
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const heroEl = document.querySelector("#hero");
    const elements = NAV_LINKS.map((link) => ({
      id: link.id,
      el: document.querySelector(link.sectionSelector),
    })).filter((entry): entry is { id: string; el: Element } => Boolean(entry.el));

    if (elements.length === 0 && !heroEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (heroEl && entry.target === heroEl) {
              setActiveNavId("");
              continue;
            }
            const matched = elements.find((item) => item.el === entry.target);
            if (matched) {
              setActiveNavId(matched.id);
            }
          }
        }
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.01 },
    );

    if (heroEl) observer.observe(heroEl);
    elements.forEach(({ el }) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleNavJump = (
    event: MouseEvent<HTMLAnchorElement>,
    item: NavLinkItem | { id: string; href: string },
  ) => {
    event.preventDefault();
    skipFocusReturnRef.current = true;
    setMobileOpen(false);
    setActiveNavId(item.id);
    scrollToTarget(item.href);
  };

  const handleCtaClick = (ctaLocation: "navbar" | "navbar_mobile") => {
    skipFocusReturnRef.current = true;
    setMobileOpen(false);
    trackStudioEvent("nav_cta_click", { cta_location: ctaLocation });
    scrollToTarget("#studio-map");
  };

  return (
    <header className="fixed top-2.5 sm:top-4 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none">
      <div
        className={`pointer-events-auto mx-auto transition-all duration-300 ease-out rounded-[26px] border border-white/65 backdrop-blur-2xl ${
          isScrolled
            ? "max-w-5xl bg-white/58 shadow-[0_18px_48px_rgba(17,19,24,0.14),inset_0_1px_0_rgba(255,255,255,0.88)]"
            : "max-w-6xl bg-white/44 shadow-[0_12px_34px_rgba(17,19,24,0.08),inset_0_1px_0_rgba(255,255,255,0.8)]"
        }`}
      >
        <div className="flex h-[64px] sm:h-[70px] items-center justify-between gap-2 sm:gap-3 px-3 sm:px-5">
          {/* Sculpted Emblem + Display Typography Brand Signature */}
          <a
            href="#hero"
            onClick={(e) => handleNavJump(e, { id: "", href: "#hero" })}
            data-cursor-label="HOME"
            className="group inline-flex min-w-0 items-center gap-2 sm:gap-3 rounded-2xl py-1 pr-1 sm:pr-2 text-graphite transition-transform duration-200 hover:scale-[1.01] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
          >
            <div className="relative flex items-center justify-center shrink-0">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-tr from-[#38BDF8]/30 via-[#A855F7]/25 to-[#F59E0B]/35 blur-md transition-opacity duration-300 group-hover:opacity-100 opacity-75"
              />
              <Image
                src="/media/sjlogo.webp"
                alt={`${BRAND_CONFIG.brandName} logo`}
                width={800}
                height={333}
                priority
                className="relative h-9 sm:h-11 w-auto object-contain shrink-0"
              />
            </div>

            <span className="flex min-w-0 flex-col border-l border-graphite/12 pl-2 sm:pl-3">
              <span className="flex items-center gap-1.5">
                <span className="font-display text-[13px] sm:text-[15.5px] font-bold tracking-[-0.03em] text-graphite leading-none truncate">
                  Suryajyoti
                </span>
                <span className="hidden sm:inline-block rounded-full border border-amber-500/35 bg-gradient-to-r from-amber-400/20 to-orange-400/20 px-1.5 py-0.5 font-mono text-[8.5px] font-bold uppercase tracking-[0.14em] text-amber-900">
                  Digitals
                </span>
              </span>
              <span className="mt-1 flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] sm:tracking-[0.14em] text-slate-text leading-none whitespace-nowrap truncate">
                <span
                  className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-solar"
                  aria-hidden="true"
                />
                <span className="truncate">
                  Spatial Studio<span className="hidden sm:inline">{" // Gaya"}</span>
                </span>
              </span>
            </span>
          </a>

          {/* Center Spatial Pill Navigation with Spring Active Capsule */}
          <nav
            aria-label="Primary studio navigation"
            className="hidden lg:flex items-center gap-1 rounded-full border border-white/60 bg-white/40 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] backdrop-blur-xl"
          >
            {NAV_LINKS.map((item) => {
              const isActive = activeNavId === item.id;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "location" : undefined}
                  onClick={(e) => handleNavJump(e, item)}
                  className={`relative inline-flex whitespace-nowrap min-h-[40px] items-center rounded-full px-4 py-2 font-display text-[11.5px] font-medium tracking-[-0.01em] transition-colors prismatic-border-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                    isActive
                      ? "text-pearl"
                      : "text-graphite/80 hover:text-graphite"
                  }`}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="spatial-nav-active-pill"
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 360, damping: 32 }
                      }
                      className="absolute inset-0 rounded-full bg-graphite shadow-sm"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span className="relative z-10">{item.label}</span>
                </a>
              );
            })}
          </nav>

          {/* Soft Futuristic CTA Pill + Mobile/Tablet Toggle */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => handleCtaClick("navbar")}
              data-cursor-label="BUILD"
              className="hidden sm:inline-flex whitespace-nowrap soft-pill-btn prismatic-border-hover min-h-[42px] items-center gap-2 bg-graphite px-5 py-2 font-display text-[11.5px] font-semibold tracking-[-0.01em] text-pearl shadow-[0_10px_24px_-8px_rgba(17,19,24,0.45)] hover:bg-graphite/95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span>Start Project</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
            </button>

            <button
              ref={mobileToggleRef}
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-studio-nav"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              className="lg:hidden soft-pill-btn prismatic-border-hover inline-flex h-11 w-11 items-center justify-center border border-white/65 bg-white/55 text-graphite backdrop-blur-md hover:bg-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Spatial Drawer inside Floating Capsule */}
        {mobileOpen ? (
          <div
            id="mobile-studio-nav"
            className="lg:hidden border-t border-white/50 bg-pearl/78 backdrop-blur-2xl rounded-b-[26px] px-4 py-4 shadow-lg"
          >
            <nav aria-label="Mobile studio navigation" className="flex flex-col gap-1.5">
              {NAV_LINKS.map((item, idx) => {
                const isActive = activeNavId === item.id;
                return (
                  <a
                    key={item.href}
                    ref={idx === 0 ? firstMobileLinkRef : undefined}
                    href={item.href}
                    aria-current={isActive ? "location" : undefined}
                    onClick={(e) => handleNavJump(e, item)}
                    className={`soft-pill-btn prismatic-border-hover flex min-h-[44px] items-center justify-between px-4 py-3 font-display text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                      isActive
                        ? "bg-graphite text-pearl"
                        : "text-graphite hover:bg-white/65"
                    }`}
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-4 w-4 text-solar" aria-hidden="true" />
                  </a>
                );
              })}
              <button
                type="button"
                onClick={() => handleCtaClick("navbar_mobile")}
                className="mt-2 soft-pill-btn prismatic-border-hover inline-flex w-full min-h-[48px] items-center justify-center gap-2 bg-graphite px-5 py-3 font-display text-xs font-semibold text-pearl shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span>Start Your Project</span>
                <ArrowUpRight className="h-4 w-4 text-solar" aria-hidden="true" />
              </button>
            </nav>
          </div>
        ) : null}
      </div>
    </header>
  );
}
