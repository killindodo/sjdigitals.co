"use client";

import { useCallback, useRef, useState } from "react";
import {
  Check,
  Clock,
  Cpu,
  Globe,
  Layers,
  MailOpen,
  MapPin,
  Minus,
  Nfc,
  PenTool,
  Plus,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { PRODUCT_FAMILIES, PRODUCT_FAMILY_BY_ID } from "@/data/services";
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
import { trackStudioEvent } from "@/lib/analytics";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";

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

interface CircuitTraceSpec {
  readonly path: string;
  readonly portX: number;
  readonly portY: number;
}

/**
 * Orthogonal circuit bus routes in the central corridor (y=258..288)
 * connecting every station boundary port to the central PROJECT CORE node at (480, 273).
 */
const STATION_CIRCUIT_TRACES: Readonly<Record<ProductFamilyId, CircuitTraceSpec>> = {
  "web-digital-menus": {
    path: "M 416 267 L 186 267 L 186 258",
    portX: 186,
    portY: 258,
  },
  "nfc-smart-cards": {
    path: "M 416 267 L 386 267 L 386 258",
    portX: 386,
    portY: 258,
  },
  "brand-print-identity": {
    path: "M 544 267 L 774 267 L 774 258",
    portX: 774,
    portY: 258,
  },
  "local-growth-listings": {
    path: "M 416 279 L 258 279 L 258 288",
    portX: 258,
    portY: 288,
  },
  "digital-invites-creatives": {
    path: "M 544 279 L 702 279 L 702 288",
    portX: 702,
    portY: 288,
  },
} as const;

const BILLING_CYCLE_LABELS: Readonly<Record<PricingTier["billingCycle"], string>> = {
  "one-time": "1-Time",
  monthly: "Monthly",
  annual: "Annual",
};

function renderFamilyIcon(
  iconName: StudioIconName,
  props: {
    className?: string;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    stroke?: string;
    strokeWidth?: number;
  }
) {
  switch (iconName) {
    case "Globe":
      return <Globe aria-hidden="true" {...props} />;
    case "Nfc":
      return <Nfc aria-hidden="true" {...props} />;
    case "PenTool":
      return <PenTool aria-hidden="true" {...props} />;
    case "MapPin":
      return <MapPin aria-hidden="true" {...props} />;
    case "MailOpen":
      return <MailOpen aria-hidden="true" {...props} />;
  }
}

function wrapBlueprintText(text: string, maxChars: number): readonly string[] {
  if (text.length <= maxChars) {
    return [text];
  }
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
      }
      current = word;
    }
  }
  if (current) {
    lines.push(current);
  }
  return lines.slice(0, 2);
}

function buildStationSpecRows(family: ProductFamily): readonly string[] {
  const maxChars = family.blueprintCoords.width < 300 ? 31 : 46;
  const rows: string[] = [];

  for (const service of family.services) {
    const wrapped = wrapBlueprintText(service.title, maxChars);
    for (const line of wrapped) {
      rows.push(line);
    }
  }

  if (rows.length < 3 && family.deliverables[0]) {
    const extra = wrapBlueprintText(family.deliverables[0], maxChars);
    for (const line of extra) {
      if (rows.length < 4) {
        rows.push(line);
      }
    }
  }

  return rows.slice(0, 4);
}

const ADDON_PRICE_LABELS: Readonly<Record<string, string>> = Object.fromEntries(
  QUOTATION_ADDONS.map((addon) => {
    const quote = calculateQuotation({ stationIds: [], addonIds: [addon.id] });
    return [addon.id, quote.lineItems[0]?.priceRangeLabel ?? addon.pricingNote];
  })
);

export function StudioFloorMap({
  selectedStationIds,
  selectedTierByFamily,
  selectedAddonIds,
  inspectedStationId,
  onToggleStation,
  onInspectStation,
  onSelectTier,
  onToggleAddon,
}: StudioFloorMapProps) {
  const { reducedMotion } = useStudioRuntime();
  const [hoveredStationId, setHoveredStationId] = useState<ProductFamilyId | null>(null);
  const [focusedStationId, setFocusedStationId] = useState<ProductFamilyId | null>(null);
  const lastHoverTrackedRef = useRef<ProductFamilyId | null>(null);

  const previewStationId = hoveredStationId ?? focusedStationId ?? inspectedStationId;
  const previewFamily = PRODUCT_FAMILY_BY_ID[previewStationId];
  const previewIsSelected = selectedStationIds.includes(previewStationId);

  const inspectedFamily = PRODUCT_FAMILY_BY_ID[inspectedStationId];
  const inspectedIsSelected = selectedStationIds.includes(inspectedStationId);
  const inspectedActiveTierId = selectedTierByFamily[inspectedStationId];
  const inspectedSummary = getStationSummary(inspectedStationId, inspectedActiveTierId);

  const trackBlueprintPreview = useCallback((familyId: ProductFamilyId) => {
    if (lastHoverTrackedRef.current === familyId) {
      return;
    }
    lastHoverTrackedRef.current = familyId;
    trackStudioEvent("blueprint_station_hover", {
      station_id: familyId,
    });
  }, []);

  const handleStationHoverEnter = useCallback(
    (familyId: ProductFamilyId) => {
      setHoveredStationId(familyId);
      trackBlueprintPreview(familyId);
    },
    [trackBlueprintPreview]
  );

  const handleStationHoverLeave = useCallback((familyId: ProductFamilyId) => {
    setHoveredStationId((prev) => (prev === familyId ? null : prev));
  }, []);

  const handleStationFocus = useCallback(
    (familyId: ProductFamilyId) => {
      setFocusedStationId(familyId);
      trackBlueprintPreview(familyId);
    },
    [trackBlueprintPreview]
  );

  const handleStationBlur = useCallback((familyId: ProductFamilyId) => {
    setFocusedStationId((prev) => (prev === familyId ? null : prev));
  }, []);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* Left 8 Columns: Architectural Blueprint Canvas + Preview Banner + Mobile Chip Bar */}
      <div className="lg:col-span-8 flex flex-col gap-3.5">
        {/* Live Hover / Focus Blueprint Telemetry Banner */}
        <div
          aria-live="polite"
          className="glass-surface rounded-2xl px-4 py-3 shadow-2xs flex flex-wrap items-center justify-between gap-3 min-h-[56px]"
        >
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center rounded-md border border-solar/25 bg-solar/10 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-800">
              {previewFamily.stationCode}
            </span>
            <span className="font-display text-sm sm:text-base font-semibold tracking-tight text-graphite truncate">
              {previewFamily.title}
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 font-mono text-xs text-slate-text">
              <Clock className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
              <span>{previewFamily.turnaround}</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="font-mono text-xs sm:text-sm font-semibold text-graphite">
              From {formatInr(previewFamily.startingPriceInr)}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] ${
                previewIsSelected
                  ? "bg-graphite text-pearl"
                  : "border border-graphite/12 bg-pearl text-slate-text"
              }`}
            >
              {previewIsSelected ? (
                <>
                  <Check className="h-3 w-3 text-solar" aria-hidden="true" />
                  <span>In Scope</span>
                </>
              ) : (
                <span>Click / Enter to Add</span>
              )}
            </span>
          </div>
        </div>

        {/* Architectural SVG Floor Map (viewBox="0 0 960 560") */}
        <div className="relative overflow-hidden rounded-2xl border border-graphite/12 bg-pearl shadow-sm">
          <svg
            viewBox="0 0 960 560"
            role="img"
            aria-label="Suryajyoti Digitals Interactive Studio Floor Plan with 5 configurable service stations connected to Project Core"
            className="block h-auto w-full select-none"
          >
            <defs>
              <pattern
                id="studio-grid-minor"
                width={24}
                height={24}
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 24 0 L 0 0 0 24"
                  fill="none"
                  stroke="#111318"
                  strokeOpacity={0.04}
                  strokeWidth={0.75}
                />
              </pattern>

              <pattern
                id="studio-grid-major"
                width={48}
                height={48}
                patternUnits="userSpaceOnUse"
              >
                <rect width={48} height={48} fill="url(#studio-grid-minor)" />
                <path
                  d="M 48 0 L 0 0 0 48"
                  fill="none"
                  stroke="#111318"
                  strokeOpacity={0.08}
                  strokeWidth={1}
                />
              </pattern>

              <linearGradient
                id="studio-prismatic-stroke"
                gradientUnits="userSpaceOnUse"
                x1={48}
                y1={48}
                x2={912}
                y2={512}
              >
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="50%" stopColor="#A855F7" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
            </defs>

            {!reducedMotion ? (
              <style>{`
                @keyframes studioCircuitFlow {
                  to {
                    stroke-dashoffset: -28;
                  }
                }
                .studio-bus-animated {
                  animation: studioCircuitFlow 1.5s linear infinite;
                }
              `}</style>
            ) : null}

            {/* Pearl Canvas & Architectural Grid */}
            <rect x={0} y={0} width={960} height={560} fill="#F7F7F5" />
            <rect x={0} y={0} width={960} height={560} fill="url(#studio-grid-major)" />

            {/* Outer Drafting Frame & Calibration Ticks */}
            <rect
              x={16}
              y={16}
              width={928}
              height={528}
              rx={10}
              fill="none"
              stroke="#111318"
              strokeOpacity={0.14}
              strokeWidth={1}
            />

            {/* Corner Dimension Ticks */}
            <g stroke="#111318" strokeOpacity={0.28} strokeWidth={1.25} aria-hidden="true">
              <path d="M 24 38 L 24 24 L 38 24" fill="none" />
              <path d="M 922 24 L 936 24 L 936 38" fill="none" />
              <path d="M 24 522 L 24 536 L 38 536" fill="none" />
              <path d="M 922 536 L 936 536 L 936 522" fill="none" />
              {/* Axis Ticks */}
              <line x1={48} y1={16} x2={48} y2={22} />
              <line x1={480} y1={16} x2={480} y2={22} />
              <line x1={912} y1={16} x2={912} y2={22} />
              <line x1={48} y1={538} x2={48} y2={544} />
              <line x1={480} y1={538} x2={480} y2={544} />
              <line x1={912} y1={538} x2={912} y2={544} />
            </g>

            {/* Architectural Mono Coordinate Headers */}
            <text
              x={48}
              y={34}
              fill="#5A6270"
              fontSize={10}
              fontFamily="var(--font-mono)"
              letterSpacing="0.14em"
            >
              SURYAJYOTI FLOOR PLAN // REV 04 // SCALE 1:1
            </text>
            <text
              x={912}
              y={34}
              textAnchor="end"
              fill="#5A6270"
              fontSize={10}
              fontFamily="var(--font-mono)"
              letterSpacing="0.14em"
            >
              GRID 24/48PX // 5 ACTIVE ZONES
            </text>

            <text
              x={48}
              y={533}
              fill="#5A6270"
              fontSize={10}
              fontFamily="var(--font-mono)"
              letterSpacing="0.12em"
            >
              X:048..912 / Y:048..512 // BUS SPINE Y:273
            </text>
            <text
              x={912}
              y={533}
              textAnchor="end"
              fill="#5A6270"
              fontSize={10}
              fontFamily="var(--font-mono)"
              letterSpacing="0.12em"
            >
              GAYA, IN // 24.7955 N, 85.0002 E
            </text>

            {/* Central Corridor Circuit Bus Lines */}
            <g aria-hidden="true">
              {/* Passive corridor guide spine */}
              <line
                x1={186}
                y1={273}
                x2={774}
                y2={273}
                stroke="#111318"
                strokeOpacity={0.07}
                strokeWidth={1}
                strokeDasharray="2 4"
              />
              <line
                x1={480}
                y1={258}
                x2={480}
                y2={261}
                stroke={
                  selectedStationIds.includes("nfc-smart-cards") ||
                  hoveredStationId === "nfc-smart-cards"
                    ? "url(#studio-prismatic-stroke)"
                    : "#111318"
                }
                strokeOpacity={
                  selectedStationIds.includes("nfc-smart-cards") ||
                  hoveredStationId === "nfc-smart-cards"
                    ? 0.9
                    : 0.2
                }
                strokeWidth={1.5}
              />

              {PRODUCT_FAMILIES.map((family) => {
                const trace = STATION_CIRCUIT_TRACES[family.id];
                const isSelected = selectedStationIds.includes(family.id);
                const isHovered = hoveredStationId === family.id;
                const isFocused = focusedStationId === family.id;
                const isActivePath = isSelected || isHovered || isFocused;

                return (
                  <g key={`bus-${family.id}`}>
                    {/* Static base trace */}
                    <path
                      d={trace.path}
                      fill="none"
                      stroke="#111318"
                      strokeOpacity={0.14}
                      strokeWidth={1.5}
                    />
                    {/* Energized prismatic trace when selected/hovered/focused */}
                    {isActivePath ? (
                      <path
                        d={trace.path}
                        fill="none"
                        stroke="url(#studio-prismatic-stroke)"
                        strokeWidth={2.4}
                        strokeDasharray="8 6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={!reducedMotion ? "studio-bus-animated" : undefined}
                      />
                    ) : null}
                    {/* Station terminal boundary port */}
                    <circle
                      cx={trace.portX}
                      cy={trace.portY}
                      r={isActivePath ? 4 : 3}
                      fill={isSelected ? "#D97706" : isActivePath ? "#38BDF8" : "#FFFFFF"}
                      stroke="#111318"
                      strokeOpacity={isActivePath ? 0.85 : 0.3}
                      strokeWidth={1.25}
                    />
                  </g>
                );
              })}

              {/* Central PROJECT CORE Architectural Junction Hub */}
              <g>
                <rect
                  x={416}
                  y={261}
                  width={128}
                  height={24}
                  rx={6}
                  fill={selectedStationIds.length > 0 ? "#111318" : "#FFFFFF"}
                  stroke={
                    selectedStationIds.length > 0
                      ? "url(#studio-prismatic-stroke)"
                      : "#111318"
                  }
                  strokeOpacity={selectedStationIds.length > 0 ? 1 : 0.25}
                  strokeWidth={selectedStationIds.length > 0 ? 1.5 : 1}
                />
                <circle
                  cx={429}
                  cy={273}
                  r={3}
                  fill={selectedStationIds.length > 0 ? "#F59E0B" : "#5A6270"}
                  fillOpacity={selectedStationIds.length > 0 ? 1 : 0.45}
                />
                <text
                  x={486}
                  y={276.5}
                  textAnchor="middle"
                  fill={selectedStationIds.length > 0 ? "#F7F7F5" : "#111318"}
                  fontSize={9.5}
                  fontWeight={600}
                  fontFamily="var(--font-mono)"
                  letterSpacing="0.14em"
                >
                  PROJECT CORE
                </text>
              </g>
            </g>

            {/* 5 Interactive Architectural Station Zones */}
            {PRODUCT_FAMILIES.map((family) => {
              const { x, y, width, height } = family.blueprintCoords;
              const isSelected = selectedStationIds.includes(family.id);
              const isInspected = inspectedStationId === family.id;
              const isHovered = hoveredStationId === family.id;
              const isFocused = focusedStationId === family.id;
              const isElevated = isSelected || isHovered || isFocused || isInspected;
              const activeTierId = selectedTierByFamily[family.id];
              const stationSummary = getStationSummary(family.id, activeTierId);
              const specRows = buildStationSpecRows(family);

              const footerPriceLabel = isSelected
                ? stationSummary?.priceRangeLabel ?? `From ${formatInr(family.startingPriceInr)}`
                : `From ${formatInr(family.startingPriceInr)}`;

              return (
                <g
                  key={family.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`${family.stationCode}: ${family.title}, ${family.turnaround}, starting at ${formatInr(family.startingPriceInr)}. ${
                    isSelected
                      ? "Selected in project estimate. Press Enter or Space to remove."
                      : "Not selected. Press Enter or Space to add to project estimate."
                  }`}
                  onClick={() => onToggleStation(family.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onToggleStation(family.id);
                    }
                  }}
                  onMouseEnter={() => handleStationHoverEnter(family.id)}
                  onMouseLeave={() => handleStationHoverLeave(family.id)}
                  onFocus={() => handleStationFocus(family.id)}
                  onBlur={() => handleStationBlur(family.id)}
                  className="cursor-pointer focus:outline-none"
                >
                  {/* Keyboard focus ring */}
                  {isFocused ? (
                    <rect
                      x={x - 4}
                      y={y - 4}
                      width={width + 8}
                      height={height + 8}
                      rx={15}
                      fill="none"
                      stroke="#111318"
                      strokeWidth={2}
                      strokeDasharray="5 3"
                    />
                  ) : null}

                  {/* Main Station Architectural Room Box */}
                  <rect
                    x={x}
                    y={y}
                    width={width}
                    height={height}
                    rx={12}
                    fill={isElevated ? "#FFFFFF" : "rgba(255, 255, 255, 0.78)"}
                    stroke={
                      isSelected
                        ? "url(#studio-prismatic-stroke)"
                        : isHovered || isInspected
                          ? "#111318"
                          : "#111318"
                    }
                    strokeOpacity={isSelected ? 1 : isHovered || isInspected ? 0.45 : 0.14}
                    strokeWidth={isSelected ? 2 : isHovered || isInspected ? 1.5 : 1}
                  />

                  {/* Inner blueprint architectural border */}
                  <rect
                    x={x + 6}
                    y={y + 6}
                    width={width - 12}
                    height={height - 12}
                    rx={8}
                    fill="none"
                    stroke="#111318"
                    strokeOpacity={isSelected ? 0.1 : 0.05}
                    strokeWidth={0.75}
                    pointerEvents="none"
                  />

                  {/* Top metadata row: Station Code + Icon + Selection Badge */}
                  <rect
                    x={x + 16}
                    y={y + 16}
                    width={62}
                    height={22}
                    rx={6}
                    fill={isSelected ? "#111318" : "rgba(217, 119, 6, 0.1)"}
                    stroke={isSelected ? "#111318" : "rgba(217, 119, 6, 0.25)"}
                    strokeWidth={0.75}
                  />
                  <text
                    x={x + 47}
                    y={y + 30.5}
                    textAnchor="middle"
                    fill={isSelected ? "#F7F7F5" : "#92400E"}
                    fontSize={10.5}
                    fontWeight={600}
                    fontFamily="var(--font-mono)"
                    letterSpacing="0.12em"
                  >
                    {family.stationCode}
                  </text>

                  {/* Station Icon Box */}
                  <rect
                    x={x + 84}
                    y={y + 16}
                    width={22}
                    height={22}
                    rx={6}
                    fill="rgba(17, 19, 24, 0.04)"
                    stroke="#111318"
                    strokeOpacity={0.1}
                    strokeWidth={0.75}
                  />
                  {renderFamilyIcon(family.iconName, {
                    x: x + 88,
                    y: y + 20,
                    width: 14,
                    height: 14,
                    stroke: isSelected ? "#D97706" : "#5A6270",
                    strokeWidth: 1.8,
                  })}

                  {/* Selection Pill */}
                  {isSelected ? (
                    <g>
                      <rect
                        x={x + width - 86}
                        y={y + 16}
                        width={70}
                        height={22}
                        rx={11}
                        fill="#111318"
                      />
                      <Check
                        x={x + width - 79}
                        y={y + 21}
                        width={12}
                        height={12}
                        stroke="#F59E0B"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                      <text
                        x={x + width - 42}
                        y={y + 30.5}
                        textAnchor="middle"
                        fill="#F7F7F5"
                        fontSize={9.5}
                        fontWeight={600}
                        fontFamily="var(--font-mono)"
                        letterSpacing="0.08em"
                      >
                        ADDED
                      </text>
                    </g>
                  ) : (
                    <g>
                      <rect
                        x={x + width - 76}
                        y={y + 16}
                        width={60}
                        height={22}
                        rx={11}
                        fill="rgba(17, 19, 24, 0.04)"
                        stroke="#111318"
                        strokeOpacity={0.14}
                        strokeWidth={0.75}
                      />
                      <Plus
                        x={x + width - 70}
                        y={y + 21}
                        width={11}
                        height={11}
                        stroke="#5A6270"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <text
                        x={x + width - 38}
                        y={y + 30.5}
                        textAnchor="middle"
                        fill="#5A6270"
                        fontSize={9.5}
                        fontWeight={600}
                        fontFamily="var(--font-mono)"
                        letterSpacing="0.08em"
                      >
                        ADD
                      </text>
                    </g>
                  )}

                  {/* Station Title */}
                  <text
                    x={x + 16}
                    y={y + 64}
                    fill="#111318"
                    fontSize={width < 300 ? 15.5 : 17.5}
                    fontWeight={600}
                    fontFamily="var(--font-display)"
                    letterSpacing="-0.015em"
                  >
                    {family.title}
                  </text>

                  {/* Spec Lines (bounded cleanly inside station width) */}
                  {specRows.map((line, lineIdx) => (
                    <g key={`${family.id}-line-${lineIdx}`}>
                      <rect
                        x={x + 16}
                        y={y + 81 + lineIdx * 18}
                        width={4}
                        height={4}
                        rx={1}
                        fill={isSelected ? "#D97706" : "#5A6270"}
                        fillOpacity={isSelected ? 0.9 : 0.45}
                      />
                      <text
                        x={x + 26}
                        y={y + 86.5 + lineIdx * 18}
                        fill="#5A6270"
                        fontSize={11.5}
                        fontFamily="var(--font-sans)"
                      >
                        {line}
                      </text>
                    </g>
                  ))}

                  {/* Bottom Architectural Footer */}
                  <line
                    x1={x + 16}
                    y1={y + height - 40}
                    x2={x + width - 16}
                    y2={y + height - 40}
                    stroke="#111318"
                    strokeOpacity={0.08}
                    strokeWidth={1}
                  />
                  <text
                    x={x + 16}
                    y={y + height - 17}
                    fill={isSelected ? "#92400E" : "#111318"}
                    fontSize={12}
                    fontWeight={600}
                    fontFamily="var(--font-mono)"
                  >
                    {footerPriceLabel}
                  </text>
                  <text
                    x={x + width - 16}
                    y={y + height - 17}
                    textAnchor="end"
                    fill="#5A6270"
                    fontSize={11}
                    fontFamily="var(--font-mono)"
                  >
                    {family.turnaround}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Synced Compact Mobile Station Chip Bar (< 768px) */}
        <div className="md:hidden" role="group" aria-label="Studio station quick selector">
          <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-text">
            Tap a station chip to add or configure
          </p>
          <div className="flex flex-wrap gap-2">
            {PRODUCT_FAMILIES.map((family) => {
              const isSelected = selectedStationIds.includes(family.id);
              const isInspected = inspectedStationId === family.id;

              return (
                <button
                  key={`mobile-chip-${family.id}`}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onToggleStation(family.id)}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                    isSelected
                      ? "border-graphite bg-graphite text-pearl shadow-xs"
                      : isInspected
                        ? "border-solar/40 bg-white text-graphite shadow-2xs"
                        : "border-graphite/12 bg-white/85 text-graphite hover:bg-white"
                  }`}
                >
                  <span
                    className={`font-mono text-[10px] uppercase tracking-[0.12em] ${
                      isSelected ? "text-solar" : "text-amber-800"
                    }`}
                  >
                    {family.stationCode}
                  </span>
                  <span className="truncate">{family.title}</span>
                  {isSelected ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-solar" aria-hidden="true" />
                  ) : (
                    <Plus className="h-3.5 w-3.5 shrink-0 text-slate-text" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right 4 Columns: Station Inspector + Tier Picker + Optional Studio Add-ons */}
      <aside
        aria-label="Station Inspector and Tier Configuration"
        className="lg:col-span-4 glass-surface rounded-2xl border border-graphite/12 p-5 sm:p-6 shadow-sm flex flex-col gap-5"
      >
        {/* Station Index Switcher Bank (inspect any station without toggling) */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-text">
              <SlidersHorizontal className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
              <span>Station Inspector</span>
            </span>
            <span className="font-mono text-[11px] text-slate-text">
              {selectedStationIds.length}/5 Active
            </span>
          </div>

          <div
            className="grid grid-cols-5 gap-1.5"
            role="tablist"
            aria-label="Inspect studio station specifications"
          >
            {PRODUCT_FAMILIES.map((family) => {
              const isInspected = inspectedStationId === family.id;
              const isSelected = selectedStationIds.includes(family.id);

              return (
                <button
                  key={`inspect-tab-${family.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isInspected}
                  aria-label={`Inspect ${family.stationCode} ${family.title}`}
                  onClick={() => onInspectStation(family.id)}
                  className={`relative inline-flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-1.5 py-1.5 font-mono text-[11px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                    isInspected
                      ? "border-graphite bg-graphite text-pearl shadow-2xs"
                      : "border-graphite/12 bg-white/80 text-graphite hover:bg-white"
                  }`}
                >
                  <span>{family.indexLabel}</span>
                  <span
                    className={`mt-1 h-1.5 w-1.5 rounded-full ${
                      isSelected
                        ? "bg-solar"
                        : isInspected
                          ? "bg-pearl/35"
                          : "bg-graphite/15"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Inspected Station Details */}
        <div className="border-t border-graphite/[0.08] pt-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-md border border-solar/25 bg-solar/10 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-800">
                  {inspectedFamily.stationCode}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-text">
                  <Clock className="h-3 w-3 text-solar" aria-hidden="true" />
                  <span>{inspectedFamily.turnaround}</span>
                </span>
              </div>
              <h3 className="mt-2 font-display text-xl font-semibold tracking-tight text-graphite">
                {inspectedFamily.title}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-text">
                {inspectedFamily.tagline}
              </p>
            </div>

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-graphite/10 bg-white/90 text-graphite">
              {renderFamilyIcon(inspectedFamily.iconName, {
                className: "h-5 w-5 text-solar",
              })}
            </div>
          </div>

          <button
            type="button"
            aria-pressed={inspectedIsSelected}
            onClick={() => onToggleStation(inspectedFamily.id)}
            className={`mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
              inspectedIsSelected
                ? "border border-graphite/18 bg-white text-graphite hover:bg-pearl"
                : "bg-graphite text-pearl shadow-xs hover:bg-graphite/90 prismatic-border-hover"
            }`}
          >
            {inspectedIsSelected ? (
              <>
                <Minus className="h-4 w-4 text-solar" aria-hidden="true" />
                <span>Remove Station from Quote</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4 text-solar" aria-hidden="true" />
                <span>
                  Add {inspectedFamily.stationCode} to Quote ({inspectedSummary?.priceRangeLabel})
                </span>
              </>
            )}
          </button>
        </div>

        {/* Tier Selector for Inspected Station */}
        <div className="border-t border-graphite/[0.08] pt-4">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-text">
              <Layers className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
              <span>Select Package Tier</span>
            </span>
            <span className="font-mono text-[11px] text-slate-text">
              {inspectedFamily.tiers.length} Options
            </span>
          </div>

          <div
            className="flex flex-col gap-2"
            role="radiogroup"
            aria-label={`${inspectedFamily.title} package tiers`}
          >
            {inspectedFamily.tiers.map((tier) => {
              const tierSummary = getStationSummary(inspectedFamily.id, tier.id);
              const isTierActive = tierSummary?.activeTier.id === tier.id;
              const priceLabel =
                tierSummary?.priceRangeLabel ??
                tier.priceNote ??
                formatInr(tier.minPriceInr);

              return (
                <button
                  key={tier.id}
                  type="button"
                  role="radio"
                  aria-checked={isTierActive}
                  onClick={() => onSelectTier(inspectedFamily.id, tier)}
                  className={`flex min-h-[44px] w-full flex-col gap-1 rounded-xl border p-3 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                    isTierActive
                      ? "border-graphite bg-white shadow-2xs ring-1 ring-graphite/10"
                      : "border-graphite/10 bg-white/65 hover:bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          isTierActive
                            ? "border-graphite bg-graphite text-pearl"
                            : "border-graphite/25 bg-pearl"
                        }`}
                        aria-hidden="true"
                      >
                        {isTierActive ? <Check className="h-2.5 w-2.5 text-solar" /> : null}
                      </span>
                      <span className="text-sm font-semibold text-graphite leading-snug">
                        {tier.label}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-semibold text-graphite whitespace-nowrap">
                      {priceLabel}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pl-6">
                    <span className="text-xs leading-relaxed text-slate-text">
                      {tier.description}
                    </span>
                    <span className="shrink-0 rounded-md border border-graphite/10 bg-pearl px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-slate-text">
                      {BILLING_CYCLE_LABELS[tier.billingCycle]}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Key Station Deliverables */}
        <div className="border-t border-graphite/[0.08] pt-4">
          <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-text">
            Included Deliverables
          </p>
          <ul className="space-y-1.5">
            {inspectedFamily.deliverables.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-xs leading-relaxed text-graphite"
              >
                <Check
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-solar"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Optional Studio Add-ons */}
        <div className="border-t border-graphite/[0.08] pt-4">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-text">
              <Sparkles className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
              <span>Optional Studio Add-ons</span>
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-slate-text">
              <Cpu className="h-3 w-3 text-solar" aria-hidden="true" />
              <span>{selectedAddonIds.length} Active</span>
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {QUOTATION_ADDONS.map((addon) => {
              const isAddonActive = selectedAddonIds.includes(addon.id);
              const addonPriceLabel = ADDON_PRICE_LABELS[addon.id] ?? addon.pricingNote;

              return (
                <button
                  key={addon.id}
                  type="button"
                  aria-pressed={isAddonActive}
                  onClick={() => onToggleAddon(addon.id)}
                  className={`flex min-h-[44px] w-full flex-col gap-1 rounded-xl border p-3 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                    isAddonActive
                      ? "border-graphite bg-graphite text-pearl shadow-xs"
                      : "border-graphite/10 bg-white/75 text-graphite hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold">
                      {isAddonActive ? (
                        <Check className="h-3.5 w-3.5 shrink-0 text-solar" aria-hidden="true" />
                      ) : (
                        <Plus className="h-3.5 w-3.5 shrink-0 text-slate-text" aria-hidden="true" />
                      )}
                      <span>{addon.label}</span>
                    </span>
                    <span
                      className={`shrink-0 font-mono text-xs font-semibold whitespace-nowrap ${
                        isAddonActive ? "text-solar" : "text-graphite"
                      }`}
                    >
                      {addonPriceLabel}
                    </span>
                  </div>
                  <span
                    className={`pl-5.5 text-xs leading-relaxed ${
                      isAddonActive ? "text-pearl/75" : "text-slate-text"
                    }`}
                  >
                    {addon.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
}
