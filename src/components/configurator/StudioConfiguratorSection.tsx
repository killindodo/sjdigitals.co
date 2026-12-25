"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Sparkles } from "lucide-react";
import { PRODUCT_FAMILIES } from "@/data/services";
import type { PricingTier, ProductFamilyId } from "@/data/services";
import { BUNDLE_RULES, getAddonById } from "@/data/pricing";
import { buildWhatsAppInquiryUrl, calculateQuotation } from "@/lib/quotation";
import { trackStudioEvent } from "@/lib/analytics";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { StudioFloorMap } from "@/components/configurator/StudioFloorMap";
import { StarterBundlesBar } from "@/components/configurator/StarterBundlesBar";
import {
  EstimateDock,
  resolveAnonymousQuoteBand,
} from "@/components/configurator/EstimateDock";
import { InquiryModal } from "@/components/contact/InquiryModal";

const DEFAULT_TIER_BY_FAMILY: Partial<Record<ProductFamilyId, string>> = Object.fromEntries(
  PRODUCT_FAMILIES.map((family) => {
    const defaultTier = family.tiers.find((tier) => tier.isDefault) ?? family.tiers[0];
    return [family.id, defaultTier.id];
  })
);

function sortStationIdsCanonically(ids: readonly ProductFamilyId[]): ProductFamilyId[] {
  const activeSet = new Set<ProductFamilyId>(ids);
  return PRODUCT_FAMILIES.filter((family) => activeSet.has(family.id)).map(
    (family) => family.id
  );
}

function pickActiveTierSelections(
  stationIds: readonly ProductFamilyId[],
  tierByFamily: Partial<Record<ProductFamilyId, string>>
): Partial<Record<ProductFamilyId, string>> {
  const result: Partial<Record<ProductFamilyId, string>> = {};
  for (const stationId of stationIds) {
    const tierId = tierByFamily[stationId];
    if (tierId) {
      result[stationId] = tierId;
    }
  }
  return result;
}

export function StudioConfiguratorSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollToTarget, subscribeServicePreselect, setGpuPaused } = useStudioRuntime();

  useEffect(() => {
    const target = sectionRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        setGpuPaused("studio-configurator", Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.04 },
    );
    observer.observe(target);
    return () => {
      observer.disconnect();
      setGpuPaused("studio-configurator", false);
    };
  }, [setGpuPaused]);

  // Refresh downstream ScrollTrigger pins if configurator height changes (bundles/addons/stations)
  useEffect(() => {
    const target = sectionRef.current;
    if (!target || typeof ResizeObserver === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);
    let timerId = 0;
    let lastHeight = Math.round(target.getBoundingClientRect().height);
    const observer = new ResizeObserver((entries) => {
      const nextHeight = Math.round(entries[0]?.contentRect.height ?? 0);
      if (Math.abs(nextHeight - lastHeight) < 8) return;
      lastHeight = nextHeight;
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 120);
    });
    observer.observe(target);
    return () => {
      observer.disconnect();
      window.clearTimeout(timerId);
    };
  }, []);

  const [selectedStationIds, setSelectedStationIds] = useState<ProductFamilyId[]>([]);
  const [selectedTierByFamily, setSelectedTierByFamily] = useState<
    Partial<Record<ProductFamilyId, string>>
  >(() => ({ ...DEFAULT_TIER_BY_FAMILY }));
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [inspectedStationId, setInspectedStationId] =
    useState<ProductFamilyId>("web-digital-menus");
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    return subscribeServicePreselect(({ familyId, tierId }) => {
      setInspectedStationId(familyId);
      setSelectedStationIds((prev) =>
        prev.includes(familyId) ? prev : sortStationIdsCanonically([...prev, familyId]),
      );
      if (tierId) {
        setSelectedTierByFamily((prev) => ({ ...prev, [familyId]: tierId }));
      }
    });
  }, [subscribeServicePreselect]);

  const activeTierSelections = useMemo(
    () => pickActiveTierSelections(selectedStationIds, selectedTierByFamily),
    [selectedStationIds, selectedTierByFamily]
  );

  const quotation = useMemo(
    () =>
      calculateQuotation({
        stationIds: selectedStationIds,
        tierSelections: activeTierSelections,
        addonIds: selectedAddonIds,
      }),
    [selectedStationIds, activeTierSelections, selectedAddonIds]
  );

  const whatsappUrl = useMemo(
    () =>
      buildWhatsAppInquiryUrl({
        stationIds: selectedStationIds,
        tierSelections: activeTierSelections,
        addonIds: selectedAddonIds,
      }),
    [selectedStationIds, activeTierSelections, selectedAddonIds]
  );

  const handleToggleStation = useCallback(
    (familyId: ProductFamilyId) => {
      setInspectedStationId(familyId);

      const alreadySelected = selectedStationIds.includes(familyId);
      const nextStationIds = alreadySelected
        ? selectedStationIds.filter((id) => id !== familyId)
        : sortStationIdsCanonically([...selectedStationIds, familyId]);

      setSelectedStationIds(nextStationIds);

      const nextQuote = calculateQuotation({
        stationIds: nextStationIds,
        tierSelections: pickActiveTierSelections(nextStationIds, selectedTierByFamily),
        addonIds: selectedAddonIds,
      });

      trackStudioEvent("studio_station_select", {
        station_id: familyId,
        tier_id: selectedTierByFamily[familyId],
        station_count: nextStationIds.length,
        quote_band: resolveAnonymousQuoteBand(nextQuote),
      });
    },
    [selectedAddonIds, selectedStationIds, selectedTierByFamily]
  );

  const handleInspectStation = useCallback(
    (familyId: ProductFamilyId) => {
      setInspectedStationId(familyId);
      const targetId = `service-card-${familyId}`;
      scrollToTarget(`#${targetId}`);

      if (typeof document !== "undefined") {
        const cardEl = document.getElementById(targetId);
        const toggleButton = cardEl?.querySelector<HTMLButtonElement>(
          "button[data-card-toggle='true']"
        );
        toggleButton?.focus({ preventScroll: true });
      }
    },
    [scrollToTarget]
  );

  const handleSelectTier = useCallback(
    (familyId: ProductFamilyId, tier: PricingTier) => {
      const nextTiers: Partial<Record<ProductFamilyId, string>> = {
        ...selectedTierByFamily,
        [familyId]: tier.id,
      };
      setSelectedTierByFamily(nextTiers);

      const alreadySelected = selectedStationIds.includes(familyId);
      const nextStationIds = alreadySelected
        ? selectedStationIds
        : sortStationIdsCanonically([...selectedStationIds, familyId]);

      if (!alreadySelected) {
        setSelectedStationIds(nextStationIds);
      }

      const nextQuote = calculateQuotation({
        stationIds: nextStationIds,
        tierSelections: pickActiveTierSelections(nextStationIds, nextTiers),
        addonIds: selectedAddonIds,
      });

      trackStudioEvent("studio_tier_select", {
        station_id: familyId,
        tier_id: tier.id,
        billing_cycle: tier.billingCycle,
        station_count: nextStationIds.length,
        quote_band: resolveAnonymousQuoteBand(nextQuote),
      });

      if (!alreadySelected) {
        trackStudioEvent("studio_station_select", {
          station_id: familyId,
          tier_id: tier.id,
          station_count: nextStationIds.length,
          quote_band: resolveAnonymousQuoteBand(nextQuote),
        });
      }
    },
    [selectedAddonIds, selectedStationIds, selectedTierByFamily]
  );

  const handleToggleAddon = useCallback(
    (addonId: string) => {
      const alreadyActive = selectedAddonIds.includes(addonId);
      const nextAddonIds = alreadyActive
        ? selectedAddonIds.filter((id) => id !== addonId)
        : [...selectedAddonIds, addonId];

      setSelectedAddonIds(nextAddonIds);

      const addon = getAddonById(addonId);
      const nextQuote = calculateQuotation({
        stationIds: selectedStationIds,
        tierSelections: activeTierSelections,
        addonIds: nextAddonIds,
      });

      trackStudioEvent("studio_addon_toggle", {
        addon_id: addonId,
        billing_cycle: addon?.billingCycle,
        station_count: selectedStationIds.length,
        quote_band: resolveAnonymousQuoteBand(nextQuote),
      });
    },
    [activeTierSelections, selectedAddonIds, selectedStationIds]
  );

  const handleRemoveStation = useCallback(
    (familyId: ProductFamilyId) => {
      const nextStationIds = selectedStationIds.filter((id) => id !== familyId);
      setSelectedStationIds(nextStationIds);

      const nextQuote = calculateQuotation({
        stationIds: nextStationIds,
        tierSelections: pickActiveTierSelections(nextStationIds, selectedTierByFamily),
        addonIds: selectedAddonIds,
      });

      trackStudioEvent("studio_station_select", {
        station_id: familyId,
        tier_id: selectedTierByFamily[familyId],
        station_count: nextStationIds.length,
        quote_band: resolveAnonymousQuoteBand(nextQuote),
      });
    },
    [selectedAddonIds, selectedStationIds, selectedTierByFamily]
  );

  const handleRemoveAddon = useCallback(
    (addonId: string) => {
      const nextAddonIds = selectedAddonIds.filter((id) => id !== addonId);
      setSelectedAddonIds(nextAddonIds);

      const addon = getAddonById(addonId);
      const nextQuote = calculateQuotation({
        stationIds: selectedStationIds,
        tierSelections: activeTierSelections,
        addonIds: nextAddonIds,
      });

      trackStudioEvent("studio_addon_toggle", {
        addon_id: addonId,
        billing_cycle: addon?.billingCycle,
        station_count: selectedStationIds.length,
        quote_band: resolveAnonymousQuoteBand(nextQuote),
      });
    },
    [activeTierSelections, selectedAddonIds, selectedStationIds]
  );

  const handleClearAll = useCallback(() => {
    setSelectedStationIds([]);
    setSelectedAddonIds([]);
  }, []);

  const handleApplyPreset = useCallback(
    (stationIds: readonly ProductFamilyId[]) => {
      const nextIds = sortStationIdsCanonically(stationIds);
      setSelectedStationIds(nextIds);
      if (nextIds[0]) {
        setInspectedStationId(nextIds[0]);
      }
      const nextQuote = calculateQuotation({
        stationIds: nextIds,
        tierSelections: pickActiveTierSelections(nextIds, selectedTierByFamily),
        addonIds: selectedAddonIds,
      });
      trackStudioEvent("studio_station_select", {
        station_id: nextIds[0],
        station_count: nextIds.length,
        quote_band: resolveAnonymousQuoteBand(nextQuote),
        cta_location: "starter_combo_preset",
      });
    },
    [selectedAddonIds, selectedTierByFamily],
  );

  const handleOpenInquiryModal = useCallback(() => {
    setIsModalOpen(true);
  }, []);

  const handleCloseInquiryModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const entryBundleRule = BUNDLE_RULES.rules[0];

  return (
    <section
      id="studio-map"
      ref={sectionRef}
      aria-labelledby="studio-map-heading"
      className="relative z-20 scroll-mt-20 border-t border-graphite/10 py-16 md:py-24 pointer-events-auto"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        {/* Section Header with Scroll Reveal */}
        <ScrollReveal className="mb-8 md:mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h2
              id="studio-map-heading"
              className="font-display text-2xl sm:text-3xl md:text-4xl font-semibold tracking-[-0.025em] text-graphite"
            >
              Build Your Package
            </h2>
            <p className="mt-2.5 text-base leading-relaxed text-slate-text">
              Tap the services you need to see an instant estimate.
            </p>
          </div>

          {entryBundleRule ? (
            <div className="inline-flex items-center gap-2 self-start rounded-full border border-graphite/12 bg-white/78 backdrop-blur-xl px-4 py-2 text-xs sm:text-sm font-medium text-graphite shadow-[0_8px_24px_-12px_rgba(17,19,24,0.16),inset_0_1px_0_rgba(255,255,255,0.95)] md:self-auto">
              <Sparkles className="h-4 w-4 shrink-0 text-solar" aria-hidden="true" />
              <span>
                Pick {entryBundleRule.minStations}+ services to save{" "}
                {entryBundleRule.discountPercentMin}%-{entryBundleRule.discountPercentMax}%
              </span>
            </div>
          ) : null}
        </ScrollReveal>

        {/* 1-Click Starter Combos & Dynamic Promo Offer Strip */}
        <StarterBundlesBar onApplyPreset={handleApplyPreset} />

        {/* Interactive Service Board + Side Estimate Column (zero overlap) */}
        <ScrollReveal delay={0.08} className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-7">
          <div className="lg:col-span-8 min-w-0">
            <StudioFloorMap
              selectedStationIds={selectedStationIds}
              selectedTierByFamily={selectedTierByFamily}
              selectedAddonIds={selectedAddonIds}
              inspectedStationId={inspectedStationId}
              onToggleStation={handleToggleStation}
              onInspectStation={handleInspectStation}
              onSelectTier={handleSelectTier}
              onToggleAddon={handleToggleAddon}
            />
          </div>

          <div className="lg:col-span-4 lg:sticky lg:top-24 min-w-0">
            <EstimateDock
              quotation={quotation}
              whatsappUrl={whatsappUrl}
              selectedStationIds={selectedStationIds}
              onRemoveStation={handleRemoveStation}
              onRemoveAddon={handleRemoveAddon}
              onInspectStation={handleInspectStation}
              onClearAll={handleClearAll}
              onOpenInquiryModal={handleOpenInquiryModal}
            />
          </div>
        </ScrollReveal>
      </div>

      {/* Accessible Inquiry Modal with Lenis Scroll-Lock */}
      <InquiryModal
        isOpen={isModalOpen}
        onClose={handleCloseInquiryModal}
        selectedStationIds={selectedStationIds}
        selectedTierByFamily={activeTierSelections}
        selectedAddonIds={selectedAddonIds}
        quotation={quotation}
        whatsappUrl={whatsappUrl}
      />
    </section>
  );
}
