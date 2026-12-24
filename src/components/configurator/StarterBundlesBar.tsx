"use client";

import { ArrowRight, Sparkles, Tag } from "lucide-react";
import type { ProductFamilyId } from "@/data/services";
import { trackStudioEvent } from "@/lib/analytics";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";
import { useStudioSite } from "@/components/studio/StudioSiteContext";

interface StarterBundlePreset {
  readonly id: string;
  readonly badge: string;
  readonly title: string;
  readonly subtitle: string;
  readonly priceNote: string;
  readonly stationIds: readonly ProductFamilyId[];
}

const STARTER_BUNDLES: readonly StarterBundlePreset[] = [
  {
    id: "shop-launch",
    badge: "MOST POPULAR",
    title: "Shop & Coaching Launch Pack",
    subtitle: "Website + Google Maps Authority + NFC Card",
    priceNote: "Save 5%-10% Combo",
    stationIds: ["web-digital-menus", "local-growth-listings", "nfc-smart-cards"],
  },
  {
    id: "restaurant-qr",
    badge: "CAFE & DINING",
    title: "Restaurant Contactless QR Pack",
    subtitle: "QR Table Menu + Maps Reviews + Print Visiting Card",
    priceNote: "Ready in 3-5 Days",
    stationIds: ["web-digital-menus", "local-growth-listings", "brand-print-identity"],
  },
  {
    id: "creator-identity",
    badge: "BRAND STARTER",
    title: "Founder Identity & NFC Pack",
    subtitle: "Vector Logo + Visiting Cards + NFC Smart Card",
    priceNote: "Starts From ₹2,699",
    stationIds: ["brand-print-identity", "nfc-smart-cards"],
  },
] as const;

export interface StarterBundlesBarProps {
  onApplyPreset: (stationIds: readonly ProductFamilyId[]) => void;
}

export function StarterBundlesBar({ onApplyPreset }: StarterBundlesBarProps) {
  const { config } = useStudioSite();
  const { scrollToTarget } = useStudioRuntime();

  const handleOfferCta = () => {
    trackStudioEvent("nav_cta_click", { cta_location: "promo_offer_bar" });
    scrollToTarget("#studio-map");
  };

  if (!config.promoBanner.enabled && !config.starterBundles.enabled) {
    return null;
  }

  return (
    <div className="mb-8 space-y-4">
      {config.promoBanner.enabled ? (
        <div className="glass-surface prismatic-border-hover flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl px-4 py-3.5 sm:px-5 shadow-xs">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/15 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-amber-900">
              <Tag className="h-3 w-3 text-solar" aria-hidden="true" />
              <span>{config.promoBanner.badge}</span>
            </span>
            <p className="text-xs sm:text-sm font-medium text-graphite">
              {config.promoBanner.text}
            </p>
          </div>
          <button
            type="button"
            onClick={handleOfferCta}
            className="soft-pill-btn inline-flex shrink-0 min-h-[44px] items-center justify-center gap-1.5 bg-graphite px-4 py-2 text-xs font-semibold text-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
          >
            <span>{config.promoBanner.ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {config.starterBundles.enabled ? (
        <div>
          <p className="mb-2.5 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-text">
            <Sparkles className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
            <span>1-Click Recommended Starter Combos</span>
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {STARTER_BUNDLES.map((bundle) => (
              <button
                key={bundle.id}
                type="button"
                onClick={() => onApplyPreset(bundle.stationIds)}
                data-cursor-label="APPLY"
                className="glass-surface prismatic-border-hover soft-pill-btn !rounded-2xl p-4 text-left flex flex-col justify-between gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-amber-800 bg-amber-500/15 px-2 py-0.5 rounded-full">
                      {bundle.badge}
                    </span>
                    <span className="font-mono tabular-nums text-[10.5px] font-semibold text-graphite">
                      {bundle.priceNote}
                    </span>
                  </div>
                  <h3 className="font-sans text-sm font-bold text-graphite">
                    {bundle.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-text">
                    {bundle.subtitle}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-graphite">
                  <span>Select Combo</span>
                  <ArrowRight className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
