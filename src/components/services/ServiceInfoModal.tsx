"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  Sparkles,
  X,
} from "lucide-react";
import {
  PRODUCT_FAMILY_BY_ID,
  type PricingTier,
  type ProductFamily,
  type ProductFamilyId,
} from "@/data/services";
import { SERVICE_SAMPLES_BY_FAMILY } from "@/data/serviceSamples";
import { formatInrRange } from "@/lib/quotation";
import { trackStudioEvent } from "@/lib/analytics";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";

function formatTierPrice(tier: PricingTier): string {
  if (tier.priceNote) return tier.priceNote;
  const range = formatInrRange(tier.minPriceInr, tier.maxPriceInr);
  if (tier.billingCycle === "monthly") return `${range}/mo`;
  if (tier.billingCycle === "annual") return `${range}/yr`;
  return range;
}

interface ServiceInfoBodyProps {
  readonly family: ProductFamily;
  readonly reducedMotion: boolean;
  readonly onClose: () => void;
  readonly onAddToEstimate: (familyId: ProductFamilyId, tierId: string) => void;
}

function ServiceInfoBody({
  family,
  reducedMotion,
  onClose,
  onAddToEstimate,
}: ServiceInfoBodyProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousActiveRef = useRef<HTMLElement | null>(null);

  const samples = SERVICE_SAMPLES_BY_FAMILY[family.id] ?? [];
  const defaultTier =
    family.tiers.find((t) => t.isDefault) ?? family.tiers[0];

  const [sampleIndex, setSampleIndex] = useState(0);
  const [selectedTierId, setSelectedTierId] = useState(defaultTier?.id ?? "");

  const activeSample = samples[sampleIndex] ?? samples[0];
  const activeTier =
    family.tiers.find((t) => t.id === selectedTierId) ?? defaultTier;

  // Capture triggering element, focus close button cleanly, restore focus & trap Tab inside dialog
  useEffect(() => {
    previousActiveRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const timer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 30);

    const handleTrapKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), video[controls], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);

      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleTrapKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleTrapKeyDown);
      if (previousActiveRef.current && document.contains(previousActiveRef.current)) {
        previousActiveRef.current.focus();
      }
      previousActiveRef.current = null;
    };
  }, []);

  const handlePrevSample = () => {
    setSampleIndex((prev) => (prev - 1 + samples.length) % samples.length);
  };

  const handleNextSample = () => {
    setSampleIndex((prev) => (prev + 1) % samples.length);
  };

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 18 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={reducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
      transition={{ duration: reducedMotion ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="glass-frosted-dark relative w-full max-w-4xl max-h-[90dvh] overflow-y-auto rounded-3xl text-white"
    >
      {/* Ambient top prism aura inside dark frosted shell */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[80%] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.22)_0%,rgba(168,85,247,0.16)_45%,rgba(245,158,11,0.12)_80%,transparent_100%)] blur-3xl"
      />

      {/* Top Sticky Frosted Header */}
      <div className="sticky top-0 z-20 flex items-start justify-between gap-4 border-b border-white/15 bg-[#10131C]/72 backdrop-blur-2xl px-5 py-4 sm:px-7 sm:py-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 font-mono tabular-nums text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-300">
              {family.indexLabel} / 05
            </span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[11px] text-slate-200">
              <Clock className="h-3 w-3 text-amber-400" aria-hidden="true" />
              <span>Ready in {family.turnaround}</span>
            </span>
          </div>

          <h2
            id={titleId}
            className="mt-1.5 font-display text-xl sm:text-2xl md:text-[1.75rem] font-semibold tracking-tight text-white"
          >
            {family.title}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-200/90">
            {family.tagline}
          </p>
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close service showcase"
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white shadow-sm backdrop-blur-md transition-colors hover:bg-white hover:text-graphite cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Main Content */}
      <div className="relative z-10 p-5 sm:p-7 space-y-6">
        {/* Work Samples Stage (3-4 Canva & Verified Client Samples in Blurred Glass) */}
        {activeSample ? (
          <section aria-label="Curated work samples">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-200" aria-live="polite">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span>
                  Curated Work Samples ({sampleIndex + 1} of {samples.length})
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrevSample}
                  aria-label="Previous work sample"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white hover:text-graphite cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleNextSample}
                  aria-label="Next work sample"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white hover:text-graphite cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Active Large Sample Frame + Floating Blurred Glass Overlay Caption */}
            <div className="relative overflow-hidden rounded-2xl border border-white/20 bg-white/[0.06] backdrop-blur-xl shadow-lg">
              <div
                className="relative aspect-[16/9] w-full overflow-hidden flex items-center justify-center"
                style={{ backgroundColor: activeSample.surfaceBg ?? "#161B26" }}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeSample.id}
                    initial={reducedMotion ? false : { opacity: 0, scale: 0.985 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reducedMotion ? undefined : { opacity: 0, scale: 0.985 }}
                    transition={{ duration: reducedMotion ? 0 : 0.22 }}
                    className="h-full w-full flex items-center justify-center"
                  >
                    {activeSample.videoSrc ? (
                      <video
                        key={activeSample.videoSrc}
                        src={activeSample.videoSrc}
                        poster={activeSample.imageSrc}
                        controls
                        muted
                        loop
                        playsInline
                        autoPlay={!reducedMotion}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={activeSample.imageSrc}
                        alt={activeSample.title}
                        className={`h-full w-full ${
                          activeSample.objectFit === "contain"
                            ? "object-contain p-4 sm:p-6 sm:pb-20"
                            : "object-cover object-top"
                        }`}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>

                <span className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#10131C]/72 backdrop-blur-xl px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white shadow-sm">
                  {activeSample.badge}
                </span>

                {/* Desktop frosted overlay caption bar */}
                <div className="hidden sm:flex absolute inset-x-0 bottom-0 items-center justify-between gap-2.5 border-t border-white/20 bg-[#10131C]/74 backdrop-blur-2xl px-5 py-3">
                  <div className="min-w-0">
                    <h3 className="font-sans text-base font-semibold text-white">
                      {activeSample.title}
                    </h3>
                    <p className="text-sm text-slate-200/95">
                      {activeSample.subtitle}
                    </p>
                  </div>

                  {activeSample.liveUrl ? (
                    <a
                      href={activeSample.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white hover:text-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <span>Visit Live Site</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              </div>

              {/* Mobile caption bar below media frame so sample stays unobstructed */}
              <div className="flex sm:hidden flex-col gap-2.5 border-t border-white/20 bg-[#10131C]/85 px-4 py-3">
                <div className="min-w-0">
                  <h3 className="font-sans text-sm font-semibold text-white">
                    {activeSample.title}
                  </h3>
                  <p className="text-xs text-slate-200/95">
                    {activeSample.subtitle}
                  </p>
                </div>

                {activeSample.liveUrl ? (
                  <a
                    href={activeSample.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white hover:text-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <span>Visit Live Site</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </div>

            {/* Frosted Glass Thumbnail Strip (3-4 Samples) */}
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {samples.map((sample, idx) => {
                const isSelected = idx === sampleIndex;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => setSampleIndex(idx)}
                    aria-pressed={isSelected}
                    className={`group overflow-hidden rounded-xl border text-left transition-all cursor-pointer backdrop-blur-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                      isSelected
                        ? "border-amber-400 ring-2 ring-amber-400/35 bg-white/18 shadow-md"
                        : "border-white/15 bg-white/[0.07] hover:border-white/35 hover:bg-white/12"
                    }`}
                  >
                    <div
                      className="aspect-[16/10] w-full overflow-hidden flex items-center justify-center border-b border-white/10"
                      style={{ backgroundColor: sample.surfaceBg ?? "#161B26" }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={sample.imageSrc}
                        alt={sample.title}
                        className={`h-full w-full transition-transform duration-300 group-hover:scale-[1.04] ${
                          sample.objectFit === "contain"
                            ? "object-contain p-1.5"
                            : "object-cover object-top"
                        }`}
                      />
                    </div>
                    <div className="p-2.5 bg-[#10131C]/55 backdrop-blur-lg">
                      <span className="block truncate font-sans text-[11px] font-semibold text-white">
                        {sample.title}
                      </span>
                      <span className="block truncate font-mono text-[10.5px] uppercase tracking-[0.06em] text-amber-300/90">
                        {sample.badge}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* Deliverables + Choose Package Tier in Dark Translucent Blurred Panels */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-1">
          <div className="md:col-span-5 rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-xl p-4">
            <h3 className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-200 mb-3">
              <Layers className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span>What&apos;s Included</span>
            </h3>
            <ul className="space-y-2">
              {family.deliverables.map((item) => (
                <li key={item} className="flex items-start gap-2 text-xs sm:text-sm text-slate-100">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-7 rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-xl p-4">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-200 mb-3">
              Select a Package Option
            </h3>
            <div className="space-y-2">
              {family.tiers.map((tier) => {
                const isSelected = activeTier?.id === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setSelectedTierId(tier.id)}
                    aria-pressed={isSelected}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer flex items-center justify-between gap-3 min-h-[44px] backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                      isSelected
                        ? "border-amber-300 bg-white text-graphite shadow-sm"
                        : "border-white/15 bg-white/[0.07] text-white hover:border-white/35 hover:bg-white/[0.14]"
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="block text-xs sm:text-sm font-semibold">
                        {tier.label}
                      </span>
                      <span
                        className={`block text-[11px] ${
                          isSelected ? "text-slate-text" : "text-slate-200/80"
                        }`}
                      >
                        {tier.description}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 font-mono tabular-nums text-xs sm:text-sm font-semibold ${
                        isSelected ? "text-amber-700" : "text-amber-300"
                      }`}
                    >
                      {formatTierPrice(tier)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Frosted Action Bar */}
      <div className="sticky bottom-0 z-20 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 border-t border-white/15 bg-[#10131C]/78 backdrop-blur-2xl px-5 py-3.5 sm:px-7">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-white/20 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Back to Showroom
        </button>

        <button
          type="button"
          onClick={() => onAddToEstimate(family.id, activeTier?.id ?? "")}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs sm:text-sm font-semibold text-graphite shadow-sm transition-colors hover:bg-pearl prismatic-border-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
        >
          <span>
            Add {activeTier ? activeTier.label : family.title} to Estimate
          </span>
          <ArrowRight className="h-4 w-4 text-amber-600" aria-hidden="true" />
        </button>
      </div>
    </motion.div>
  );
}

export function ServiceInfoModal() {
  const {
    openedServiceInfo,
    closeServiceInfo,
    requestServicePreselect,
    scrollToTarget,
    setScrollLocked,
    reducedMotion,
  } = useStudioRuntime();

  const family = openedServiceInfo
    ? PRODUCT_FAMILY_BY_ID[openedServiceInfo]
    : null;

  useEffect(() => {
    if (!family) return;
    setScrollLocked(true);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeServiceInfo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      setScrollLocked(false);
    };
  }, [family, closeServiceInfo, setScrollLocked]);

  const handleAddToEstimate = (familyId: ProductFamilyId, tierId: string) => {
    requestServicePreselect(familyId, tierId || undefined);
    trackStudioEvent("studio_station_select", {
      station_id: familyId,
      tier_id: tierId || undefined,
      cta_location: "service_info_modal",
    });
    closeServiceInfo();
    window.setTimeout(() => {
      scrollToTarget("#studio-map");
    }, 120);
  };

  return (
    <AnimatePresence>
      {family ? (
        <motion.div
          key="service-info-backdrop"
          data-lenis-prevent="true"
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeServiceInfo();
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090B10]/55 backdrop-blur-lg p-3 sm:p-6 pointer-events-auto"
        >
          <ServiceInfoBody
            key={family.id}
            family={family}
            reducedMotion={reducedMotion}
            onClose={closeServiceInfo}
            onAddToEstimate={handleAddToEstimate}
          />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
