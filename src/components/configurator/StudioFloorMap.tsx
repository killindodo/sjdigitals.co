"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Clock,
  Globe,
  MailOpen,
  MapPin,
  Nfc,
  PenTool,
  Plus,
  Sparkles,
} from "lucide-react";
import { PRODUCT_FAMILIES } from "@/data/services";
import type {
  PricingTier,
  ProductFamilyId,
  StudioIconName,
} from "@/data/services";
import { QUOTATION_ADDONS } from "@/data/pricing";
import {
  calculateQuotation,
  formatInr,
  getStationSummary,
} from "@/lib/quotation";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";
import {
  getFriendlyAddonHint,
  getFriendlyAddonLabel,
  getFriendlyFamilyDescription,
  getFriendlyFamilyTitle,
  getFriendlyTierLabel,
} from "@/components/configurator/configuratorLabels";

export interface StudioFloorMapProps {
  readonly selectedStationIds: readonly ProductFamilyId[];
  readonly selectedTierByFamily: Partial<Record<ProductFamilyId, string>>;
  readonly selectedAddonIds: readonly string[];
  readonly inspectedStationId: ProductFamilyId;
  readonly onToggleStation: (familyId: ProductFamilyId) => void;
  readonly onInspectStation: (familyId: ProductFamilyId) => void;
  readonly onSelectTier: (familyId: ProductFamilyId, tier: PricingTier) => void;
  readonly onToggleAddon: (addonId: string) => void;
}

function renderFamilyIcon(iconName: StudioIconName, className: string) {
  switch (iconName) {
    case "Globe":
      return <Globe aria-hidden="true" className={className} />;
    case "Nfc":
      return <Nfc aria-hidden="true" className={className} />;
    case "PenTool":
      return <PenTool aria-hidden="true" className={className} />;
    case "MapPin":
      return <MapPin aria-hidden="true" className={className} />;
    case "MailOpen":
      return <MailOpen aria-hidden="true" className={className} />;
  }
}

const ADDON_PRICE_LABELS: Readonly<Record<string, string>> = Object.fromEntries(
  QUOTATION_ADDONS.map((addon) => {
    const quote = calculateQuotation({ stationIds: [], addonIds: [addon.id] });
    return [addon.id, quote.lineItems[0]?.priceRangeLabel ?? addon.pricingNote];
  })
);

function getBentoSpanClass(index: number): string {
  if (index < 3) {
    return "md:col-span-1 lg:col-span-2";
  }
  if (index === 3) {
    return "md:col-span-1 lg:col-span-3";
  }
  return "md:col-span-2 lg:col-span-3";
}

export function StudioFloorMap({
  selectedStationIds,
  selectedTierByFamily,
  selectedAddonIds,
  onToggleStation,
  onSelectTier,
  onToggleAddon,
}: StudioFloorMapProps) {
  const { reducedMotion } = useStudioRuntime();

  const tierTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* 5-Card Interactive Service Grid */}
      <div
        role="group"
        aria-label="Choose services for your package"
        className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-start lg:grid-cols-6 lg:gap-5"
      >
        {PRODUCT_FAMILIES.map((family, index) => {
          const isSelected = selectedStationIds.includes(family.id);
          const friendlyTitle = getFriendlyFamilyTitle(family.id, family.title);
          const friendlyDescription = getFriendlyFamilyDescription(
            family.id,
            family.tagline
          );
          const activeTierId = selectedTierByFamily[family.id];
          const activeSummary = getStationSummary(family.id, activeTierId);
          const activeTier = activeSummary?.activeTier ?? family.tiers[0];
          const startingPriceLabel = `From ${formatInr(family.startingPriceInr)}`;
          const spanClass = getBentoSpanClass(index);

          return (
            <div
              key={family.id}
              id={`service-card-${family.id}`}
              className={`${spanClass} scroll-mt-28 relative rounded-2xl p-[1.5px] transition-transform duration-200 hover:-translate-y-0.5 ${
                isSelected
                  ? "-translate-y-0.5 bg-[linear-gradient(135deg,#38BDF8_0%,#A855F7_50%,#F59E0B_100%)] shadow-[0_14px_32px_-14px_rgba(17,19,24,0.18)]"
                  : "bg-graphite/12 shadow-2xs prismatic-border-hover"
              }`}
            >
              <div
                className={`rounded-[14.5px] transition-colors ${
                  isSelected ? "bg-white" : "bg-white/95 hover:bg-white"
                }`}
              >
                {/* Primary Card Toggle Surface */}
                <button
                  type="button"
                  data-card-toggle="true"
                  aria-pressed={isSelected}
                  aria-label={`${friendlyTitle}. ${friendlyDescription}. ${startingPriceLabel}. Ready in ${family.turnaround}. ${
                    isSelected ? "Selected. Tap to remove." : "Tap to select."
                  }`}
                  onClick={() => onToggleStation(family.id)}
                  className="flex min-h-[208px] w-full cursor-pointer flex-col justify-between gap-5 rounded-[14.5px] p-5 text-left sm:p-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  <div>
                    {/* Top Row: Icon + Selection Pill */}
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                          isSelected
                            ? "border-graphite bg-graphite text-pearl"
                            : "border-graphite/10 bg-pearl text-graphite"
                        }`}
                      >
                        {renderFamilyIcon(family.iconName, "h-5 w-5 text-solar")}
                      </span>

                      <span
                        className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                          isSelected
                            ? "bg-graphite text-pearl"
                            : "border border-graphite/15 bg-pearl text-graphite"
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                            <span>Selected</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5 text-slate-text" aria-hidden="true" />
                            <span>Select</span>
                          </>
                        )}
                      </span>
                    </div>

                    {/* Title + Plain-English Description */}
                    <h3 className="mt-4 font-display text-lg sm:text-xl font-semibold tracking-tight text-graphite">
                      {friendlyTitle}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-text">
                      {friendlyDescription}
                    </p>
                  </div>

                  {/* Bottom Row: Price + Turnaround Pill */}
                  <div className="flex flex-wrap items-end justify-between gap-2 pt-1">
                    <div>
                      {isSelected && activeSummary ? (
                        <>
                          <span className="block text-[11px] font-medium text-amber-800">
                            {getFriendlyTierLabel(activeTier.id, activeTier.label)}
                          </span>
                          <span className="font-display text-base sm:text-lg font-semibold text-graphite">
                            {activeSummary.priceRangeLabel}
                          </span>
                        </>
                      ) : (
                        <span className="font-display text-base sm:text-lg font-semibold text-graphite">
                          {startingPriceLabel}
                        </span>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1.5 rounded-full border border-graphite/10 bg-pearl px-2.5 py-1 text-xs font-medium text-slate-text">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-solar" aria-hidden="true" />
                      <span>Ready in {family.turnaround}</span>
                    </span>
                  </div>
                </button>

                {/* Inline Tier Options (revealed inside card when selected) */}
                <AnimatePresence initial={false}>
                  {isSelected ? (
                    <motion.div
                      key={`tiers-${family.id}`}
                      initial={reducedMotion ? false : { opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
                      transition={tierTransition}
                      onClick={(event) => event.stopPropagation()}
                      className="border-t border-graphite/10 px-5 pt-3.5 pb-5 sm:px-6"
                    >
                      <p className="mb-2.5 text-xs font-medium text-slate-text">
                        Choose an option:
                      </p>

                      <div
                        role="group"
                        aria-label={`${friendlyTitle} options`}
                        className="flex flex-wrap gap-2"
                      >
                        {family.tiers.map((tier) => {
                          const tierSummary = getStationSummary(family.id, tier.id);
                          const isTierActive = activeTier.id === tier.id;
                          const shortLabel = getFriendlyTierLabel(tier.id, tier.label);
                          const tierPrice =
                            tierSummary?.priceRangeLabel ??
                            tier.priceNote ??
                            formatInr(tier.minPriceInr);

                          return (
                            <button
                              key={tier.id}
                              type="button"
                              aria-pressed={isTierActive}
                              onClick={(event) => {
                                event.stopPropagation();
                                onSelectTier(family.id, tier);
                              }}
                              className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                                isTierActive
                                  ? "border-graphite bg-graphite text-pearl shadow-2xs"
                                  : "border-graphite/15 bg-pearl/70 text-graphite hover:border-graphite/30 hover:bg-pearl"
                              }`}
                            >
                              {isTierActive ? (
                                <Check
                                  className="h-3.5 w-3.5 shrink-0 text-solar"
                                  aria-hidden="true"
                                />
                              ) : null}
                              <span className="font-semibold">{shortLabel}</span>
                              <span
                                className={
                                  isTierActive ? "text-pearl/80" : "text-slate-text"
                                }
                              >
                                {tierPrice}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {activeTier.description ? (
                        <p className="mt-2.5 text-xs leading-relaxed text-slate-text">
                          {activeTier.description}
                        </p>
                      ) : null}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
      </div>

      {/* Optional Extras Row */}
      <div className="rounded-2xl border border-graphite/12 bg-white/90 p-5 shadow-2xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="inline-flex items-center gap-2 font-display text-base sm:text-lg font-semibold tracking-tight text-graphite">
              <Sparkles className="h-4 w-4 text-solar" aria-hidden="true" />
              <span>Optional Extras</span>
            </h3>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-text">
              Add faster turnaround, extra team cards, or monthly Google Maps care if needed.
            </p>
          </div>

          {selectedAddonIds.length > 0 ? (
            <span className="inline-flex items-center rounded-full bg-graphite px-3 py-1 text-xs font-semibold text-pearl">
              {selectedAddonIds.length}{" "}
              {selectedAddonIds.length === 1 ? "extra" : "extras"} added
            </span>
          ) : null}
        </div>

        <div
          role="group"
          aria-label="Optional extras"
          className="mt-4 flex flex-wrap gap-2.5"
        >
          {QUOTATION_ADDONS.map((addon) => {
            const isAddonActive = selectedAddonIds.includes(addon.id);
            const friendlyLabel = getFriendlyAddonLabel(addon.id, addon.label);
            const friendlyHint = getFriendlyAddonHint(addon.id, addon.description);
            const addonPriceLabel = ADDON_PRICE_LABELS[addon.id] ?? addon.pricingNote;

            return (
              <button
                key={addon.id}
                type="button"
                aria-pressed={isAddonActive}
                title={friendlyHint}
                onClick={() => onToggleAddon(addon.id)}
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-2.5 text-left text-xs sm:text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                  isAddonActive
                    ? "border-graphite bg-graphite text-pearl shadow-xs"
                    : "border-graphite/15 bg-pearl/75 text-graphite hover:border-graphite/30 hover:bg-pearl prismatic-border-hover"
                }`}
              >
                {isAddonActive ? (
                  <Check className="h-4 w-4 shrink-0 text-solar" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4 shrink-0 text-slate-text" aria-hidden="true" />
                )}
                <span className="font-semibold">{friendlyLabel}</span>
                <span
                  className={`text-xs font-medium ${
                    isAddonActive ? "text-solar" : "text-slate-text"
                  }`}
                >
                  +{addonPriceLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
