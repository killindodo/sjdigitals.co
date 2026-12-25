"use client";

import { useState, type PointerEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Clock,
  Eye,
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
  ProductFamily,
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

interface ServiceAuraTheme {
  readonly auraRgba: string;
  readonly ringGradient: string;
  readonly badgeTint: string;
}

const SERVICE_AURA_BY_ID: Readonly<Record<ProductFamilyId, ServiceAuraTheme>> = {
  "web-digital-menus": {
    auraRgba: "rgba(56, 189, 248, 0.24)",
    ringGradient: "linear-gradient(135deg, #38BDF8 0%, #6366F1 55%, #F59E0B 100%)",
    badgeTint: "text-sky-600",
  },
  "nfc-smart-cards": {
    auraRgba: "rgba(217, 119, 6, 0.22)",
    ringGradient: "linear-gradient(135deg, #F59E0B 0%, #A855F7 55%, #38BDF8 100%)",
    badgeTint: "text-amber-600",
  },
  "brand-print-identity": {
    auraRgba: "rgba(168, 85, 247, 0.22)",
    ringGradient: "linear-gradient(135deg, #A855F7 0%, #EC4899 55%, #F59E0B 100%)",
    badgeTint: "text-purple-600",
  },
  "local-growth-listings": {
    auraRgba: "rgba(66, 133, 244, 0.22)",
    ringGradient:
      "linear-gradient(135deg, #EA4335 0%, #FBBC04 34%, #34A853 68%, #4285F4 100%)",
    badgeTint: "text-blue-600",
  },
  "digital-invites-creatives": {
    auraRgba: "rgba(16, 185, 129, 0.22)",
    ringGradient: "linear-gradient(135deg, #10B981 0%, #D97706 55%, #F59E0B 100%)",
    badgeTint: "text-emerald-600",
  },
};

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

/**
 * Interactive morphing service emblem that animates into the service's signature
 * silhouette (website window, NFC wave card, fanned brand cards, 4-color Google pin,
 * or royal invite crest) when hovered or selected.
 */
function ServiceMorphEmblem({
  familyId,
  active,
  reducedMotion,
}: {
  readonly familyId: ProductFamilyId;
  readonly active: boolean;
  readonly reducedMotion: boolean;
}) {
  const spring = reducedMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 320, damping: 24 };

  if (familyId === "web-digital-menus") {
    return (
      <motion.svg
        width="68"
        height="48"
        viewBox="0 0 68 48"
        fill="none"
        aria-hidden="true"
        animate={active ? { scale: 1.06, y: -2 } : { scale: 0.96, y: 0 }}
        transition={spring}
        className="pointer-events-none shrink-0"
      >
        <rect
          x="2"
          y="4"
          width="46"
          height="36"
          rx="6"
          fill="#FFFFFF"
          stroke={active ? "#0284C7" : "#CBD5E1"}
          strokeWidth="1.5"
        />
        <line x1="2" y1="12" x2="48" y2="12" stroke="#E2E8F0" strokeWidth="1.2" />
        <circle cx="8" cy="8" r="1.5" fill="#EF4444" />
        <circle cx="13" cy="8" r="1.5" fill="#F59E0B" />
        <circle cx="18" cy="8" r="1.5" fill="#10B981" />
        <motion.rect
          x="7"
          y="17"
          width="24"
          height="4"
          rx="2"
          fill={active ? "#38BDF8" : "#94A3B8"}
          animate={active ? { width: 32 } : { width: 22 }}
          transition={spring}
        />
        <rect x="7" y="24" width="18" height="3" rx="1.5" fill="#CBD5E1" />
        <rect x="7" y="30" width="28" height="5" rx="2" fill="#F1F5F9" />
        {/* Floating QR Phone */}
        <motion.g
          animate={active ? { x: 2, y: -3, rotate: 4 } : { x: 0, y: 0, rotate: 0 }}
          transition={spring}
        >
          <rect
            x="40"
            y="14"
            width="24"
            height="32"
            rx="4"
            fill="#111318"
            stroke="#D97706"
            strokeWidth="1.3"
          />
          <rect x="45" y="19" width="14" height="14" rx="2" fill="#F7F7F5" />
          <rect x="48" y="22" width="3" height="3" fill="#111318" />
          <rect x="53" y="22" width="3" height="3" fill="#111318" />
          <rect x="48" y="27" width="3" height="3" fill="#111318" />
          <rect x="53" y="27" width="3" height="3" fill="#D97706" />
        </motion.g>
      </motion.svg>
    );
  }

  if (familyId === "nfc-smart-cards") {
    return (
      <motion.svg
        width="68"
        height="48"
        viewBox="0 0 68 48"
        fill="none"
        aria-hidden="true"
        animate={active ? { scale: 1.07, rotate: -3 } : { scale: 0.96, rotate: 0 }}
        transition={spring}
        className="pointer-events-none shrink-0"
      >
        <rect
          x="6"
          y="10"
          width="46"
          height="30"
          rx="5"
          fill="#111318"
          stroke="#D97706"
          strokeWidth="1.5"
        />
        <rect x="12" y="20" width="9" height="7" rx="1.5" fill="#F59E0B" />
        <rect x="12" y="32" width="20" height="2.2" rx="1" fill="#F7F7F5" opacity="0.7" />
        <motion.path
          d="M55 18C59 22 59 28 55 32"
          stroke="#38BDF8"
          strokeWidth="1.8"
          strokeLinecap="round"
          animate={active ? { opacity: 1, pathLength: 1 } : { opacity: 0.4, pathLength: 0.8 }}
          transition={spring}
        />
        <motion.path
          d="M59 14C65 20 65 30 59 36"
          stroke="#A855F7"
          strokeWidth="1.8"
          strokeLinecap="round"
          animate={active ? { opacity: 1, x: 1.5 } : { opacity: 0.3, x: 0 }}
          transition={spring}
        />
        <motion.path
          d="M42 18C45 21 45 25 42 28"
          stroke="#F59E0B"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </motion.svg>
    );
  }

  if (familyId === "brand-print-identity") {
    return (
      <motion.svg
        width="68"
        height="48"
        viewBox="0 0 68 48"
        fill="none"
        aria-hidden="true"
        animate={active ? { scale: 1.07 } : { scale: 0.96 }}
        transition={spring}
        className="pointer-events-none shrink-0"
      >
        {/* Back Card fanning out on hover/select */}
        <motion.rect
          x="8"
          y="12"
          width="36"
          height="24"
          rx="4"
          fill="#F7F7F5"
          stroke="#A855F7"
          strokeWidth="1.3"
          animate={active ? { rotate: -12, x: -3, y: -2 } : { rotate: -4, x: 0, y: 0 }}
          transition={spring}
        />
        {/* Front Matte Graphite Visiting Card */}
        <motion.rect
          x="20"
          y="14"
          width="38"
          height="25"
          rx="4"
          fill="#111318"
          stroke="#D97706"
          strokeWidth="1.5"
          animate={active ? { rotate: 5, x: 2 } : { rotate: 0, x: 0 }}
          transition={spring}
        />
        <circle cx="31" cy="25" r="4.5" stroke="#F59E0B" strokeWidth="1.5" />
        <rect x="39" y="22" width="13" height="2" rx="1" fill="#F7F7F5" />
        <rect x="39" y="26.5" width="9" height="1.8" rx="0.9" fill="#94A3B8" />
      </motion.svg>
    );
  }

  if (familyId === "local-growth-listings") {
    return (
      <motion.svg
        width="68"
        height="48"
        viewBox="0 0 68 48"
        fill="none"
        aria-hidden="true"
        animate={active ? { scale: 1.08, y: -3 } : { scale: 0.96, y: 0 }}
        transition={spring}
        className="pointer-events-none shrink-0"
      >
        {/* Pulse Radar Ring */}
        <motion.ellipse
          cx="34"
          cy="41"
          rx="14"
          ry="4"
          stroke="#4285F4"
          strokeWidth="1.4"
          style={{ transformOrigin: "34px 41px" }}
          animate={active ? { scale: 1.2, opacity: 0.85 } : { scale: 0.9, opacity: 0.35 }}
          transition={spring}
        />
        {/* 4-Color Google Maps Pin */}
        <path
          d="M34 4C25.7 4 19 10.7 19 19C19 29.8 34 40 34 40C34 40 49 29.8 49 19C49 10.7 42.3 4 34 4Z"
          fill="#34A853"
        />
        <path d="M34 4C25.7 4 19 10.7 19 19C19 21.8 19.9 24.5 21.3 27L34 19V4Z" fill="#EA4335" />
        <path d="M34 4V19L47.5 25.5C48.5 23.5 49 21.3 49 19C49 10.7 42.3 4 34 4Z" fill="#4285F4" />
        <path d="M21.3 27C24.4 32.3 30.8 37.8 34 40V19L21.3 27Z" fill="#FBBC04" />
        <circle cx="34" cy="18.5" r="6" fill="#FFFFFF" />
        <circle cx="34" cy="18.5" r="2.6" fill="#4285F4" />
      </motion.svg>
    );
  }

  // digital-invites-creatives
  return (
    <motion.svg
      width="68"
      height="48"
      viewBox="0 0 68 48"
      fill="none"
      aria-hidden="true"
      animate={active ? { scale: 1.07, y: -2 } : { scale: 0.96, y: 0 }}
      transition={spring}
      className="pointer-events-none shrink-0"
    >
      <rect
        x="10"
        y="12"
        width="48"
        height="30"
        rx="5"
        fill="#FAF6EE"
        stroke="#D97706"
        strokeWidth="1.5"
      />
      <motion.path
        d="M11 14L34 29L57 14"
        stroke="#D97706"
        strokeWidth="1.5"
        strokeLinejoin="round"
        animate={active ? { y: -2 } : { y: 0 }}
        transition={spring}
      />
      <motion.circle
        cx="34"
        cy="17"
        r="6.5"
        fill="#0F5132"
        stroke="#F5C469"
        strokeWidth="1.4"
        animate={active ? { scale: 1.15 } : { scale: 1 }}
        transition={spring}
      />
      <circle cx="34" cy="17" r="2" fill="#F5C469" />
    </motion.svg>
  );
}

const ADDON_PRICE_LABELS: Readonly<Record<string, string>> = Object.fromEntries(
  QUOTATION_ADDONS.map((addon) => {
    const quote = calculateQuotation({ stationIds: [], addonIds: [addon.id] });
    return [addon.id, quote.lineItems[0]?.priceRangeLabel ?? addon.pricingNote];
  }),
);

function getBentoSpanClass(index: number): string {
  if (index === 4) {
    return "md:col-span-2";
  }
  return "md:col-span-1";
}

interface MagicalServiceCardProps {
  readonly family: ProductFamily;
  readonly index: number;
  readonly isSelected: boolean;
  readonly activeTierId?: string;
  readonly reducedMotion: boolean;
  readonly onToggleStation: (familyId: ProductFamilyId) => void;
  readonly onSelectTier: (familyId: ProductFamilyId, tier: PricingTier) => void;
  readonly onExploreSamples: (familyId: ProductFamilyId) => void;
}

function MagicalServiceCard({
  family,
  index,
  isSelected,
  activeTierId,
  reducedMotion,
  onToggleStation,
  onSelectTier,
  onExploreSamples,
}: MagicalServiceCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  const aura = SERVICE_AURA_BY_ID[family.id];
  const friendlyTitle = getFriendlyFamilyTitle(family.id, family.title);
  const friendlyDescription = getFriendlyFamilyDescription(
    family.id,
    family.tagline,
  );
  const activeSummary = getStationSummary(family.id, activeTierId);
  const activeTier = activeSummary?.activeTier ?? family.tiers[0];
  const startingPriceLabel = `From ${formatInr(family.startingPriceInr)}`;
  const spanClass = getBentoSpanClass(index);

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rx = ((y / rect.height) - 0.5) * -4.2;
    const ry = ((x / rect.width) - 0.5) * 4.2;
    e.currentTarget.style.setProperty("--mx", `${x}px`);
    e.currentTarget.style.setProperty("--my", `${y}px`);
    e.currentTarget.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
    e.currentTarget.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
  };

  const handlePointerLeave = (e: PointerEvent<HTMLDivElement>) => {
    setIsHovered(false);
    e.currentTarget.style.setProperty("--rx", "0deg");
    e.currentTarget.style.setProperty("--ry", "0deg");
  };

  const isVisualActive = isHovered || isSelected;

  return (
    <motion.div
      id={`service-card-${family.id}`}
      initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{
        duration: reducedMotion ? 0 : 0.44,
        delay: reducedMotion ? 0 : index * 0.06,
        ease: [0.16, 1, 0.3, 1],
      }}
      onPointerEnter={() => setIsHovered(true)}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        reducedMotion
          ? undefined
          : ({
              transform: isVisualActive
                ? "perspective(950px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateY(-3px)"
                : "perspective(950px) rotateX(0deg) rotateY(0deg) translateY(0px)",
              background: isVisualActive ? aura.ringGradient : undefined,
            } as React.CSSProperties)
      }
      className={`${spanClass} group scroll-mt-28 relative rounded-2xl p-[1.5px] transition-[transform,box-shadow,background] duration-250 ease-out ${
        isSelected
          ? "shadow-[0_20px_44px_-16px_rgba(17,19,24,0.24)]"
          : "bg-gradient-to-br from-white/90 via-graphite/12 to-graphite/18 shadow-[0_12px_30px_-16px_rgba(17,19,24,0.14)] hover:shadow-[0_18px_38px_-14px_rgba(17,19,24,0.2)]"
      }`}
    >
      <div
        className={`relative overflow-hidden rounded-[14.5px] transition-colors backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.95)] ${
          isSelected
            ? "bg-white/88"
            : "bg-white/70 hover:bg-white/84"
        }`}
      >
        {/* Pointer-tracking service aura spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: isVisualActive ? 1 : 0,
            background: `radial-gradient(280px circle at var(--mx, 50%) var(--my, 35%), ${aura.auraRgba}, transparent 70%)`,
          }}
        />

        {/* Primary Card Toggle Surface */}
        <div className="relative flex min-h-[214px] flex-col justify-between gap-4 p-5 sm:p-6">
          <button
            type="button"
            data-card-toggle="true"
            aria-pressed={isSelected}
            aria-label={`${friendlyTitle}. ${friendlyDescription}. ${startingPriceLabel}. Ready in ${family.turnaround}. ${
              isSelected ? "Selected. Tap to remove." : "Tap to select."
            }`}
            onClick={() => onToggleStation(family.id)}
            className="w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite rounded-xl"
          >
            {/* Top Row: Morphing Service Shape + Selection Pill */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                    isSelected
                      ? "border-graphite bg-graphite text-pearl"
                      : "border-graphite/10 bg-pearl/90 text-graphite"
                  }`}
                >
                  {renderFamilyIcon(family.iconName, "h-5 w-5 text-solar")}
                </span>

                <ServiceMorphEmblem
                  familyId={family.id}
                  active={isVisualActive}
                  reducedMotion={reducedMotion}
                />
              </div>

              <span
                className={`inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  isSelected
                    ? "bg-graphite text-pearl"
                    : "border border-graphite/15 bg-pearl/90 text-graphite"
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
            <h3 className="mt-4 font-sans text-lg sm:text-xl font-bold tracking-tight text-graphite">
              {friendlyTitle}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-text">
              {friendlyDescription}
            </p>
          </button>

          {/* Bottom Row: Price + Turnaround + Samples Peek */}
          <div className="relative flex flex-wrap items-center justify-between gap-2 pt-1">
            <div>
              {isSelected && activeSummary ? (
                <>
                  <span className="block font-mono text-[11px] uppercase tracking-[0.12em] font-medium text-amber-700">
                    {getFriendlyTierLabel(activeTier.id, activeTier.label)}
                  </span>
                  <span className="font-mono tabular-nums text-base sm:text-lg font-semibold text-graphite">
                    {activeSummary.priceRangeLabel}
                  </span>
                </>
              ) : (
                <span className="font-mono tabular-nums text-base sm:text-lg font-semibold text-amber-700">
                  {startingPriceLabel}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-graphite/10 bg-pearl/90 px-2.5 py-1 text-xs font-medium text-slate-text">
                <Clock className="h-3.5 w-3.5 shrink-0 text-solar" aria-hidden="true" />
                <span>Ready in {family.turnaround}</span>
              </span>

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onExploreSamples(family.id);
                }}
                aria-label={`View work samples for ${friendlyTitle}`}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/65 bg-white/50 backdrop-blur-md px-3.5 py-1.5 text-xs font-semibold text-graphite shadow-2xs transition-colors hover:bg-graphite hover:text-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
              >
                <Eye className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                <span>Samples</span>
              </button>
            </div>
          </div>
        </div>

        {/* Inline Tier Options (frame-by-frame smooth stretch inside card when selected) */}
        <AnimatePresence initial={false}>
          {isSelected ? (
            <motion.div
              key={`tiers-${family.id}`}
              initial={reducedMotion ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={reducedMotion ? undefined : { opacity: 0, height: 0 }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 280, damping: 32, mass: 0.85 }
              }
              onClick={(event) => event.stopPropagation()}
              className="relative overflow-hidden border-t border-graphite/10"
            >
              <div className="px-5 pt-3.5 pb-5 sm:px-6">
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
                      className={`soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 border px-4 py-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                        isTierActive
                          ? "border-graphite bg-graphite text-pearl shadow-sm"
                          : "border-white/60 bg-white/48 backdrop-blur-md text-graphite hover:bg-white/75"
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
                        className={`font-mono tabular-nums ${
                          isTierActive ? "text-pearl/85" : "text-slate-text"
                        }`}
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
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

export function StudioFloorMap({
  selectedStationIds,
  selectedTierByFamily,
  selectedAddonIds,
  onToggleStation,
  onSelectTier,
  onToggleAddon,
}: StudioFloorMapProps) {
  const { reducedMotion, openServiceInfo } = useStudioRuntime();

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* 5-Card Interactive Service Grid with Magical Morphing & Aura */}
      <div
        role="group"
        aria-label="Choose services for your package"
        className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-start lg:gap-5"
      >
        {PRODUCT_FAMILIES.map((family, index) => (
          <MagicalServiceCard
            key={family.id}
            family={family}
            index={index}
            isSelected={selectedStationIds.includes(family.id)}
            activeTierId={selectedTierByFamily[family.id]}
            reducedMotion={reducedMotion}
            onToggleStation={onToggleStation}
            onSelectTier={onSelectTier}
            onExploreSamples={openServiceInfo}
          />
        ))}
      </div>

      {/* Optional Extras Row (Sculpted Frosted Glass) */}
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.985 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: reducedMotion ? 0 : 0.42, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-2xl border border-graphite/14 bg-white/74 backdrop-blur-xl p-5 shadow-[0_14px_34px_-16px_rgba(17,19,24,0.14),inset_0_1px_0_rgba(255,255,255,0.95)] sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="inline-flex items-center gap-2 font-sans text-base sm:text-lg font-bold tracking-tight text-graphite">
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
                className={`soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 border px-4 py-2.5 text-left text-xs sm:text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                  isAddonActive
                    ? "border-graphite bg-graphite text-pearl shadow-xs"
                    : "border-white/60 bg-white/46 backdrop-blur-md text-graphite hover:bg-white/75"
                }`}
              >
                {isAddonActive ? (
                  <Check className="h-4 w-4 shrink-0 text-solar" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4 shrink-0 text-slate-text" aria-hidden="true" />
                )}
                <span className="font-semibold">{friendlyLabel}</span>
                <span
                  className={`font-mono tabular-nums text-xs font-medium ${
                    isAddonActive ? "text-solar" : "text-slate-text"
                  }`}
                >
                  +{addonPriceLabel}
                </span>
              </button>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
