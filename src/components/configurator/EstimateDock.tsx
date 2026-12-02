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
import type { QuotationResult } from "@/lib/quotation";
import { formatInrRange } from "@/lib/quotation";
import { trackStudioEvent } from "@/lib/analytics";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";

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

  return parts.length > 0 ? `Includes recurring: ${parts.join(" + ")}` : null;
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

  const motionTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const };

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
    <div className="relative z-30 mt-6 lg:sticky lg:bottom-4 pointer-events-auto">
      <AnimatePresence mode="wait" initial={false}>
        {!hasSelection ? (
          <motion.div
            key="estimate-dock-empty"
            initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.99 }}
            transition={motionTransition}
            className="glass-surface rounded-2xl border border-graphite/12 p-4 sm:px-6 sm:py-4 shadow-lg"
          >
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-graphite/12 bg-white text-graphite">
                  <Layers className="h-5 w-5 text-solar" aria-hidden="true" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-amber-800">
                      Build Your Project // 0 Selected
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm font-medium text-graphite">
                    Select 1+ stations on the blueprint to build your estimate
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleWhatsAppClick}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-graphite/15 bg-white px-4 py-2.5 text-sm font-medium text-graphite shadow-2xs transition-colors hover:bg-pearl prismatic-border-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  <MessageCircle className="h-4 w-4 text-solar" aria-hidden="true" />
                  <span>Send to WhatsApp</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-text" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={handleOpenInquiry}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-graphite px-5 py-2.5 text-sm font-medium text-pearl shadow-sm transition-colors hover:bg-graphite/90 prismatic-border-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  <Send className="h-4 w-4 text-solar" aria-hidden="true" />
                  <span>Submit Online Enquiry</span>
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="estimate-dock-active"
            initial={reducedMotion ? false : { opacity: 0, y: 14, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 10, scale: 0.99 }}
            transition={motionTransition}
            className="glass-surface rounded-2xl border border-graphite/15 p-4 sm:p-5 shadow-xl"
          >
            {/* Combo Rule Banner or Next-Tier Combo Hint */}
            {quotation.comboDiscountApplied && quotation.comboRule ? (
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-solar/30 bg-solar/10 px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
                  <span className="text-xs sm:text-sm font-semibold text-graphite">
                    {quotation.comboRule.label} Unlocked ({quotation.comboRule.discountPercentMin}
                    %-{quotation.comboRule.discountPercentMax}% Studio Adjustment)
                  </span>
                </div>
                {quotation.indicativeComboRangeInr ? (
                  <span className="font-mono text-xs font-semibold text-amber-900">
                    Indicative Combo: {quotation.indicativeComboRangeInr.formattedRange}
                  </span>
                ) : null}
              </div>
            ) : selectedStationIds.length === 1 ? (
              <div className="mb-3.5 flex items-center gap-2 rounded-xl border border-graphite/10 bg-white/80 px-3.5 py-2 text-xs text-slate-text">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-solar" aria-hidden="true" />
                <span>Add 1 more station to unlock 5%-10% Studio Combo</span>
              </div>
            ) : null}

            {/* Active Station & Add-on Badges */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-graphite px-3 py-2 font-mono text-xs font-semibold text-pearl">
                <Layers className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                <span>
                  {selectedStationIds.length}{" "}
                  {selectedStationIds.length === 1 ? "Station" : "Stations"}
                </span>
              </span>

              {stationLineItems.map((item) => {
                const familyId = item.familyId as ProductFamilyId;
                return (
                  <div
                    key={`dock-station-${item.id}`}
                    className="inline-flex min-h-[44px] items-center overflow-hidden rounded-xl border border-graphite/12 bg-white/95 shadow-2xs"
                  >
                    <button
                      type="button"
                      onClick={() => onInspectStation(familyId)}
                      aria-label={`Inspect ${item.stationCode} ${item.title} tier details`}
                      className="inline-flex min-h-[44px] items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-pearl cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-graphite"
                    >
                      <span className="font-mono text-[11px] font-semibold text-amber-800">
                        {item.stationCode}
                      </span>
                      <span className="text-xs sm:text-sm font-medium text-graphite">
                        {item.title}
                      </span>
                      <span className="hidden sm:inline font-mono text-xs text-slate-text">
                        {item.priceRangeLabel}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveStation(familyId)}
                      aria-label={`Remove ${item.title} from estimate`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border-l border-graphite/10 text-slate-text transition-colors hover:bg-graphite hover:text-pearl cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-graphite"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}

              {addonLineItems.map((addon) => (
                <div
                  key={`dock-addon-${addon.id}`}
                  className="inline-flex min-h-[44px] items-center overflow-hidden rounded-xl border border-solar/25 bg-solar/10"
                >
                  <span className="px-3 py-2 text-xs font-medium text-graphite">
                    {addon.title}{" "}
                    <span className="font-mono text-amber-900">({addon.priceRangeLabel})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveAddon(addon.id)}
                    aria-label={`Remove add-on ${addon.title}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border-l border-solar/20 text-amber-900 transition-colors hover:bg-graphite hover:text-pearl cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-graphite"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={onClearAll}
                aria-label="Reset all selected stations and add-ons"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-graphite/12 bg-white/75 px-3 py-2 font-mono text-xs text-slate-text transition-colors hover:bg-white hover:text-graphite cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>

            {/* Bottom Summary + Primary CTAs */}
            <div className="flex flex-col gap-4 border-t border-graphite/[0.08] pt-3.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
                <div>
                  <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-slate-text">
                    Indicative INR Estimate
                  </span>
                  <div className="mt-0.5 flex flex-wrap items-baseline gap-2.5">
                    <span
                      aria-live="polite"
                      className="font-display text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-graphite"
                    >
                      {quotation.formattedTotalRange}
                    </span>
                    {recurringNote ? (
                      <span className="font-mono text-xs font-medium text-amber-800">
                        {recurringNote}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="inline-flex items-center gap-1.5 rounded-lg border border-graphite/10 bg-pearl px-3 py-1.5 font-mono text-xs text-graphite">
                  <Clock className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                  <span>Turnaround: {quotation.estimatedTurnaround}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleWhatsAppClick}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-graphite/15 bg-white px-4 py-2.5 text-sm font-medium text-graphite shadow-2xs transition-colors hover:bg-pearl prismatic-border-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  <MessageCircle className="h-4 w-4 text-solar" aria-hidden="true" />
                  <span>Send to WhatsApp</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-text" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={handleOpenInquiry}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-graphite px-5 py-2.5 text-sm font-medium text-pearl shadow-sm transition-colors hover:bg-graphite/90 prismatic-border-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  <Send className="h-4 w-4 text-solar" aria-hidden="true" />
                  <span>Submit Online Enquiry</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
