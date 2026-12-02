"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { BRAND_CONFIG } from "@/data/brand";
import { trackStudioEvent } from "@/lib/analytics";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";
import { SunEmblemMark } from "@/components/navigation/SunEmblemMark";

interface NavLinkItem {
  readonly label: string;
  readonly href: string;
}

const NAV_LINKS: readonly NavLinkItem[] = [
  { label: "Showcase", href: "#showcase" },
  { label: "Studio Map", href: "#studio-map" },
  { label: "Selected Work", href: "#selected-work" },
] as const;

export function Navbar() {
  const { scrollToTarget } = useStudioRuntime();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const handleNavJump = (event: MouseEvent<HTMLAnchorElement>, target: string) => {
    event.preventDefault();
    setMobileOpen(false);
    scrollToTarget(target);
  };

  const handleCtaClick = (ctaLocation: "navbar" | "navbar_mobile") => {
    setMobileOpen(false);
    trackStudioEvent("nav_cta_click", { cta_location: ctaLocation });
    scrollToTarget("#studio-map");
  };

  return (
    <header className="fixed top-0 inset-x-0 z-40 glass-surface border-b border-graphite/[0.08] pointer-events-auto">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <a
          href="#hero"
          onClick={(e) => handleNavJump(e, "#hero")}
          className="inline-flex items-center gap-2.5 rounded-lg py-1 pr-2 text-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
        >
          <SunEmblemMark size={26} className="shrink-0" />
          <span className="font-display text-base sm:text-[17px] font-semibold tracking-tight text-graphite">
            {BRAND_CONFIG.brandName}
          </span>
          <span className="hidden lg:inline-flex border-l border-graphite/15 pl-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-text">
            Gaya // Studio
          </span>
        </a>

        <nav
          aria-label="Primary studio navigation"
          className="hidden md:flex items-center gap-1"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleNavJump(e, item.href)}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-text transition-colors hover:bg-graphite/[0.05] hover:text-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleCtaClick("navbar")}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-graphite px-4 py-2 text-sm font-medium text-pearl shadow-sm transition-colors hover:bg-graphite/90 prismatic-border-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
          >
            <span>Build Your Project</span>
            <ArrowUpRight className="h-4 w-4 text-solar" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-studio-nav"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-graphite/12 bg-white/80 text-graphite transition-colors hover:bg-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div
          id="mobile-studio-nav"
          className="md:hidden border-t border-graphite/10 bg-pearl/95 backdrop-blur-lg px-4 py-4 shadow-lg"
        >
          <nav aria-label="Mobile studio navigation" className="flex flex-col gap-1.5">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleNavJump(e, item.href)}
                className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-graphite transition-colors hover:bg-graphite/[0.05]"
              >
                <span>{item.label}</span>
                <ArrowUpRight className="h-4 w-4 text-slate-text" aria-hidden="true" />
              </a>
            ))}
            <button
              type="button"
              onClick={() => handleCtaClick("navbar_mobile")}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-graphite px-4 py-3 text-sm font-medium text-pearl shadow-sm transition-colors hover:bg-graphite/90 cursor-pointer"
            >
              <span>Build Your Project</span>
              <ArrowUpRight className="h-4 w-4 text-solar" aria-hidden="true" />
            </button>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
