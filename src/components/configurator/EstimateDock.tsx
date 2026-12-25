"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Clock,
  Layers,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import type { ProductFamilyId } from "@/data/services";
import { BUNDLE_RULES } from "@/data/pricing";
import type { QuotationResult } from "@/lib/quotation";
import { formatInrRange } from "@/lib/quotation";
import { trackStudioEvent } from "@/lib/analytics";
import { StudioBorderBeam } from "@/components/branding/StudioVectors";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";
import {
  getFriendlyAddonLabel,
  getFriendlyFamilyTitle,
  getFriendlyTierLabel,
} from "@/components/configurator/configuratorLabels";

export interface EstimateDockProps {
  readonly quotation: QuotationResult;
  readonly whatsappUrl: string;
  readonly selectedStationIds: readonly ProductFamilyId[];
  readonly onRemoveStation: (familyId: ProductFamilyId) => void;
  readonly onRemoveAddon: (addonId: string) => void;
  readonly onInspectStation: (familyId: ProductFamilyId) => void;
  readonly onClearAll: () => void;
  readonly onOpenInquiryModal: () => void;
}

export function resolveAnonymousQuoteBand(quotation: QuotationResult): string {
  if (quotation.maxTotalInr <= 0) {
    return "empty";
  }
  if (quotation.maxTotalInr < 2000) {
    return "under_2k";
  }
  if (quotation.maxTotalInr < 5000) {
    return "2k_5k";
  }
  if (quotation.maxTotalInr < 10000) {
    return "5k_10k";
  }
  if (quotation.maxTotalInr < 20000) {
    return "10k_20k";
  }
  return "20k_plus";
}

function buildRecurringBreakdownNote(quotation: QuotationResult): string | null {
  if (!quotation.hasRecurringItems) {
    return null;
  }

  const parts: string[] = [];
  const { monthlyMinInr, monthlyMaxInr, annualMinInr, annualMaxInr } =
    quotation.billingBreakdown;

  if (monthlyMaxInr > 0) {
    parts.push(`${formatInrRange(monthlyMinInr, monthlyMaxInr)}/mo`);
  }
  if (annualMaxInr > 0) {
    parts.push(`${formatInrRange(annualMinInr, annualMaxInr)}/yr`);
  }

  return parts.length > 0 ? `Includes ${parts.join(" + ")}` : null;
}

export function EstimateDock({
  quotation,
  whatsappUrl,
  selectedStationIds,
  onRemoveStation,
  onRemoveAddon,
  onInspectStation,
  onClearAll,
  onOpenInquiryModal,
}: EstimateDockProps) {
  const { reducedMotion } = useStudioRuntime();

  const stationLineItems = quotation.lineItems.filter(
    (item) => item.kind === "station" && item.familyId !== null
  );
  const addonLineItems = quotation.lineItems.filter((item) => item.kind === "addon");
  const hasSelection = quotation.lineItems.length > 0;
  const quoteBand = resolveAnonymousQuoteBand(quotation);
  const recurringNote = buildRecurringBreakdownNote(quotation);
  const entryBundleRule = BUNDLE_RULES.rules[0];

  const motionTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const };

  const handleWhatsAppClick = () => {
    trackStudioEvent("whatsapp_cta_click", {
      cta_location: "estimate_dock",
      station_count: selectedStationIds.length,
      quote_band: quoteBand,
    });
  };

  const handleOpenInquiry = () => {
    trackStudioEvent("quotation_estimate_viewed", {
      cta_location: "estimate_dock",
      station_count: selectedStationIds.length,
      quote_band: quoteBand,
    });
    onOpenInquiryModal();
  };

  return (
    <div className="relative z-30 pointer-events-auto">
      <AnimatePresence mode="wait" initial={false}>
        {!hasSelection ? (
          <motion.div
            key="estimate-dock-empty"
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 8 }}
            transition={motionTransition}
            className="rounded-2xl border border-graphite/14 bg-white/78 backdrop-blur-xl p-5 shadow-[0_20px_50px_-20px_rgba(17,19,24,0.2),inset_0_1px_0_rgba(255,255,255,0.95)]"
          >
            <div className="flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-graphite/12 bg-white text-graphite">
                  <Layers className="h-5 w-5 text-solar" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-amber-800">
                    0 services selected
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-graphite">
                    Tap any service card to see your instant estimate
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col items-stretch gap-2.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleWhatsAppClick}
                  className="soft-pill-btn prismatic-border-hover inline-flex min-h-[48px] w-full items-center justify-center gap-2 border border-white/65 bg-white/55 backdrop-blur-md px-5 py-2.5 text-sm font-semibold text-graphite shadow-2xs hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  <MessageCircle className="h-4 w-4 text-solar" aria-hidden="true" />
                  <span>Send on WhatsApp</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-text" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={handleOpenInquiry}
                  className="soft-pill-btn prismatic-border-hover inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 bg-graphite px-5 py-2.5 text-sm font-semibold text-pearl shadow-sm hover:bg-graphite/95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  <Send className="h-4 w-4 text-solar" aria-hidden="true" />
                  <span>Get Detailed Quote</span>
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="estimate-dock-active"
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 8 }}
            transition={motionTransition}
            className="relative overflow-hidden rounded-2xl border border-graphite/18 bg-white/84 backdrop-blur-xl p-4 sm:p-5 shadow-[0_24px_60px_-20px_rgba(17,19,24,0.24),inset_0_1px_0_rgba(255,255,255,0.95)]"
          >
            {!reducedMotion ? (
              <StudioBorderBeam size={110} duration={9} borderWidth={1.5} colorFrom="#38BDF8" colorTo="#D97706" />
            ) : null}
            {/* Bundle Savings Banner or Next-Step Nudge */}
            {quotation.comboDiscountApplied && quotation.comboRule ? (
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-solar/30 bg-solar/10 px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
                  <span className="text-xs sm:text-sm font-semibold text-graphite">
                    Bundle Savings: {quotation.comboRule.discountPercentMin}%-
                    {quotation.comboRule.discountPercentMax}% off
                  </span>
                </div>
                {quotation.indicativeComboRangeInr ? (
                  <span className="text-xs sm:text-sm font-semibold text-amber-900">
                    With bundle:{" "}
                    <span className="font-mono tabular-nums">
                      {quotation.indicativeComboRangeInr.formattedRange}
                    </span>
                  </span>
                ) : null}
              </div>
            ) : selectedStationIds.length === 1 && entryBundleRule ? (
              <div className="mb-3.5 flex items-center gap-2 rounded-xl border border-graphite/10 bg-white/85 px-3.5 py-2 text-xs text-slate-text">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-solar" aria-hidden="true" />
                <span>
                  Add 1 more service to unlock {entryBundleRule.discountPercentMin}%-
                  {entryBundleRule.discountPercentMax}% bundle savings
                </span>
              </div>
            ) : null}

            {/* Selected Count & Removable Service Pills */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-graphite px-3.5 py-2 text-xs sm:text-sm font-semibold text-pearl">
                <Layers className="h-4 w-4 text-solar" aria-hidden="true" />
                <span>
                  {selectedStationIds.length}{" "}
                  {selectedStationIds.length === 1 ? "service" : "services"} selected
                </span>
              </span>

              {stationLineItems.map((item) => {
                const familyId = item.familyId as ProductFamilyId;
                const friendlyTitle = getFriendlyFamilyTitle(familyId, item.title);
                const shortTier = getFriendlyTierLabel(item.id, item.tierLabel);

                return (
                  <div
                    key={`dock-service-${item.id}`}
                    className="inline-flex min-h-[44px] max-w-full items-center overflow-hidden rounded-xl border border-graphite/12 bg-white shadow-2xs"
                  >
                    <button
                      type="button"
                      onClick={() => onInspectStation(familyId)}
                      aria-label={`View options for ${friendlyTitle} (${shortTier})`}
                      className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center gap-1.5 px-3 py-2 text-left text-xs sm:text-sm transition-colors hover:bg-pearl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-graphite"
                    >
                      <span className="min-w-0 truncate font-semibold text-graphite">
                        {friendlyTitle}
                      </span>
                      <span className="hidden sm:inline shrink-0 text-xs text-slate-text">
                        ({shortTier})
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveStation(familyId)}
                      aria-label={`Remove ${friendlyTitle} from estimate`}
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border-l border-graphite/10 text-slate-text transition-colors hover:bg-graphite hover:text-pearl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-graphite"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}

              {addonLineItems.map((addon) => {
                const friendlyAddon = getFriendlyAddonLabel(addon.id, addon.title);

                return (
                  <div
                    key={`dock-addon-${addon.id}`}
                    className="inline-flex min-h-[44px] max-w-full items-center overflow-hidden rounded-xl border border-solar/25 bg-solar/10"
                  >
                    <span className="min-w-0 truncate px-3 py-2 text-xs sm:text-sm font-medium text-graphite">
                      {friendlyAddon}{" "}
                      <span className="font-mono tabular-nums text-xs font-semibold text-amber-900">
                        ({addon.priceRangeLabel})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveAddon(addon.id)}
                      aria-label={`Remove ${friendlyAddon}`}
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border-l border-solar/20 text-amber-900 transition-colors hover:bg-graphite hover:text-pearl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-graphite"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={onClearAll}
                aria-label="Clear all selected services and extras"
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-graphite/12 bg-white/85 px-3 py-2 text-xs font-medium text-slate-text transition-colors hover:bg-white hover:text-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>

            {/* Bottom Summary + Primary CTAs */}
            <div className="flex flex-col gap-4 border-t border-graphite/[0.08] pt-3.5">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div>
                  <span className="block text-xs font-medium text-slate-text">
                    Estimated Total
                  </span>
                  <div className="mt-0.5 flex flex-wrap items-baseline gap-2.5">
                    <span
                      aria-live="polite"
                      className="font-mono tabular-nums text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-graphite"
                    >
                      {quotation.formattedTotalRange}
                    </span>
                    {recurringNote ? (
                      <span className="font-mono tabular-nums text-xs sm:text-sm font-medium text-amber-800">
                        {recurringNote}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="inline-flex items-center gap-1.5 rounded-full border border-graphite/10 bg-pearl px-3 py-1.5 text-xs font-medium text-graphite">
                  <Clock className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                  <span>Ready in {quotation.estimatedTurnaround}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col items-stretch gap-2.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleWhatsAppClick}
                  className="soft-pill-btn prismatic-border-hover inline-flex min-h-[48px] w-full items-center justify-center gap-2 border border-white/65 bg-white/55 backdrop-blur-md px-5 py-2.5 text-sm font-semibold text-graphite shadow-2xs hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  <MessageCircle className="h-4 w-4 text-solar" aria-hidden="true" />
                  <span>Send on WhatsApp</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-text" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={handleOpenInquiry}
                  className="soft-pill-btn prismatic-border-hover inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 bg-graphite px-5 py-2.5 text-sm font-semibold text-pearl shadow-sm hover:bg-graphite/95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  <Send className="h-4 w-4 text-solar" aria-hidden="true" />
                  <span>Get Detailed Quote</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
