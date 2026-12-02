import { BRAND_CONFIG } from "../data/brand.ts";
import type {
  BillingCycle,
  LegacyServiceId,
  PricingTier,
  ProductFamily,
  ProductFamilyId,
  TurnaroundDays,
} from "../data/services.ts";
import { PRODUCT_FAMILIES, getProductFamilyById } from "../data/services.ts";
import type { BundleRule, QuotationAddon } from "../data/pricing.ts";
import {
  getAddonById,
  getPricingTierById,
  resolveBundleRule,
} from "../data/pricing.ts";

export interface QuotationInput {
  readonly stationIds: readonly ProductFamilyId[];
  readonly tierSelections?: Partial<Record<ProductFamilyId, string>>;
  readonly addonIds?: readonly string[];
}

export interface QuotationLineItem {
  readonly id: string;
  readonly kind: "station" | "addon";
  readonly familyId: ProductFamilyId | null;
  readonly stationCode: string | null;
  readonly title: string;
  readonly tierLabel: string;
  readonly billingCycle: BillingCycle;
  readonly minInr: number;
  readonly maxInr: number;
  readonly priceRangeLabel: string;
  readonly serviceIds: readonly LegacyServiceId[];
}

export interface IndicativeComboRange {
  readonly minInr: number;
  readonly maxInr: number;
  readonly formattedRange: string;
}

export interface BillingBreakdown {
  readonly oneTimeMinInr: number;
  readonly oneTimeMaxInr: number;
  readonly monthlyMinInr: number;
  readonly monthlyMaxInr: number;
  readonly annualMinInr: number;
  readonly annualMaxInr: number;
}

export interface QuotationResult {
  readonly lineItems: readonly QuotationLineItem[];
  readonly minTotalInr: number;
  readonly maxTotalInr: number;
  readonly formattedTotalRange: string;
  readonly estimatedTurnaround: string;
  readonly estimatedTurnaroundDays: TurnaroundDays;
  readonly comboDiscountApplied: boolean;
  readonly comboRule: BundleRule | null;
  readonly comboNote: string | null;
  readonly indicativeComboRangeInr: IndicativeComboRange | null;
  readonly selectedServiceIds: readonly LegacyServiceId[];
  readonly hasRecurringItems: boolean;
  readonly billingBreakdown: BillingBreakdown;
}

export interface StationSummary {
  readonly familyId: ProductFamilyId;
  readonly stationCode: string;
  readonly indexLabel: string;
  readonly title: string;
  readonly tagline: string;
  readonly activeTier: PricingTier;
  readonly serviceCount: number;
  readonly serviceNames: readonly string[];
  readonly deliverables: readonly string[];
  readonly turnaround: string;
  readonly startingPriceInr: number;
  readonly priceRangeLabel: string;
}

export interface WhatsAppMessageOptions {
  readonly businessType?: string;
  readonly note?: string;
}

const INR_NUMBER_FORMATTER = new Intl.NumberFormat(BRAND_CONFIG.currency.locale, {
  maximumFractionDigits: 0,
});

function sanitizeInr(value: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return Math.round(value);
}

function formatBillingSuffix(billingCycle: BillingCycle): string {
  if (billingCycle === "monthly") {
    return "/mo";
  }
  if (billingCycle === "annual") {
    return "/yr";
  }
  return "";
}

function formatCyclePriceRange(
  minInr: number,
  maxInr: number,
  billingCycle: BillingCycle
): string {
  return `${formatInrRange(minInr, maxInr)}${formatBillingSuffix(billingCycle)}`;
}

function computeBillingBreakdown(lineItems: readonly QuotationLineItem[]): BillingBreakdown {
  let oneTimeMinInr = 0;
  let oneTimeMaxInr = 0;
  let monthlyMinInr = 0;
  let monthlyMaxInr = 0;
  let annualMinInr = 0;
  let annualMaxInr = 0;

  for (const item of lineItems) {
    if (item.billingCycle === "monthly") {
      monthlyMinInr += item.minInr;
      monthlyMaxInr += item.maxInr;
    } else if (item.billingCycle === "annual") {
      annualMinInr += item.minInr;
      annualMaxInr += item.maxInr;
    } else {
      oneTimeMinInr += item.minInr;
      oneTimeMaxInr += item.maxInr;
    }
  }

  return {
    oneTimeMinInr,
    oneTimeMaxInr,
    monthlyMinInr,
    monthlyMaxInr,
    annualMinInr,
    annualMaxInr,
  };
}

function computeIndicativeComboRange(
  minTotalInr: number,
  maxTotalInr: number,
  comboRule: BundleRule | null
): IndicativeComboRange | null {
  if (!comboRule) {
    return null;
  }
  const minInr = Math.round(minTotalInr * (1 - comboRule.discountPercentMax / 100));
  const maxInr = Math.round(maxTotalInr * (1 - comboRule.discountPercentMin / 100));
  return {
    minInr,
    maxInr,
    formattedRange: formatInrRange(minInr, maxInr),
  };
}

function computeEstimatedTurnaround(
  selectedFamilies: readonly ProductFamily[],
  selectedAddons: readonly QuotationAddon[]
): { readonly label: string; readonly days: TurnaroundDays } {
  if (selectedFamilies.length === 0 && selectedAddons.length === 0) {
    return {
      label: "Select a station",
      days: { min: 0, max: 0 },
    };
  }

  const hasExpress = selectedAddons.some((addon) => addon.acceleratesTurnaround === true);
  if (hasExpress) {
    return {
      label: "24-48 hours",
      days: { min: 1, max: 2 },
    };
  }

  if (selectedFamilies.length === 0) {
    return {
      label: "1-3 days",
      days: { min: 1, max: 3 },
    };
  }

  const minDays = Math.max(...selectedFamilies.map((family) => family.turnaroundDays.min));
  const extraStationBuffer = Math.max(0, selectedFamilies.length - 2);
  const maxDays =
    Math.max(...selectedFamilies.map((family) => family.turnaroundDays.max)) + extraStationBuffer;

  if (minDays === 1 && maxDays === 2) {
    return {
      label: "24-48 hours",
      days: { min: 1, max: 2 },
    };
  }

  return {
    label: `${minDays}-${maxDays} days`,
    days: { min: minDays, max: maxDays },
  };
}

/** Formats a numeric INR amount using Indian grouping without decimals (e.g. ₹4,999). */
export function formatInr(amount: number): string {
  const safeAmount = sanitizeInr(amount);
  return `${BRAND_CONFIG.currency.symbol}${INR_NUMBER_FORMATTER.format(safeAmount)}`;
}

/** Formats an inclusive INR price range, collapsing identical bounds to a single value. */
export function formatInrRange(minInr: number, maxInr: number): string {
  const safeA = sanitizeInr(minInr);
  const safeB = sanitizeInr(maxInr);
  const low = Math.min(safeA, safeB);
  const high = Math.max(safeA, safeB);

  if (low === high) {
    return formatInr(low);
  }
  return `${formatInr(low)} - ${formatInr(high)}`;
}

/** Computes itemized studio quotation totals, service IDs, turnaround, and combo eligibility. */
export function calculateQuotation(input: QuotationInput): QuotationResult {
  const selectedStationSet = new Set<string>(input.stationIds ?? []);
  const selectedFamilies = PRODUCT_FAMILIES.filter((family) =>
    selectedStationSet.has(family.id)
  );

  const uniqueAddonIds: string[] = [];
  const seenAddons = new Set<string>();
  for (const addonId of input.addonIds ?? []) {
    if (!seenAddons.has(addonId)) {
      seenAddons.add(addonId);
      uniqueAddonIds.push(addonId);
    }
  }

  const selectedAddons: QuotationAddon[] = [];
  for (const addonId of uniqueAddonIds) {
    const addon = getAddonById(addonId);
    if (addon) {
      selectedAddons.push(addon);
    }
  }

  const lineItems: QuotationLineItem[] = [];
  const serviceIdSet = new Set<LegacyServiceId>();

  for (const family of selectedFamilies) {
    const requestedTierId = input.tierSelections?.[family.id];
    const activeTier = getPricingTierById(family.id, requestedTierId);
    if (!activeTier) {
      continue;
    }

    for (const serviceId of activeTier.includedServiceIds) {
      serviceIdSet.add(serviceId);
    }

    lineItems.push({
      id: activeTier.id,
      kind: "station",
      familyId: family.id,
      stationCode: family.stationCode,
      title: family.title,
      tierLabel: activeTier.label,
      billingCycle: activeTier.billingCycle,
      minInr: activeTier.minPriceInr,
      maxInr: activeTier.maxPriceInr,
      priceRangeLabel: formatCyclePriceRange(
        activeTier.minPriceInr,
        activeTier.maxPriceInr,
        activeTier.billingCycle
      ),
      serviceIds: activeTier.includedServiceIds,
    });
  }

  for (const addon of selectedAddons) {
    for (const serviceId of addon.includedServiceIds) {
      serviceIdSet.add(serviceId);
    }

    lineItems.push({
      id: addon.id,
      kind: "addon",
      familyId: null,
      stationCode: null,
      title: addon.label,
      tierLabel: addon.pricingNote,
      billingCycle: addon.billingCycle,
      minInr: addon.minPriceInr,
      maxInr: addon.maxPriceInr,
      priceRangeLabel: formatCyclePriceRange(
        addon.minPriceInr,
        addon.maxPriceInr,
        addon.billingCycle
      ),
      serviceIds: addon.includedServiceIds,
    });
  }

  const minTotalInr = lineItems.reduce((sum, item) => sum + item.minInr, 0);
  const maxTotalInr = lineItems.reduce((sum, item) => sum + item.maxInr, 0);
  const formattedTotalRange = formatInrRange(minTotalInr, maxTotalInr);

  const comboRule = resolveBundleRule(selectedFamilies.length);
  const comboDiscountApplied = comboRule !== null;
  const comboNote = comboRule ? comboRule.note : null;
  const indicativeComboRangeInr = computeIndicativeComboRange(
    minTotalInr,
    maxTotalInr,
    comboRule
  );

  const turnaround = computeEstimatedTurnaround(selectedFamilies, selectedAddons);
  const billingBreakdown = computeBillingBreakdown(lineItems);
  const hasRecurringItems =
    billingBreakdown.monthlyMaxInr > 0 || billingBreakdown.annualMaxInr > 0;

  return {
    lineItems,
    minTotalInr,
    maxTotalInr,
    formattedTotalRange,
    estimatedTurnaround: turnaround.label,
    estimatedTurnaroundDays: turnaround.days,
    comboDiscountApplied,
    comboRule,
    comboNote,
    indicativeComboRangeInr,
    selectedServiceIds: Array.from(serviceIdSet),
    hasRecurringItems,
    billingBreakdown,
  };
}

/** Builds a presentation-ready station summary for StudioFloorMap and SpecHud. */
export function getStationSummary(
  familyId: ProductFamilyId,
  tierId?: string
): StationSummary | null {
  const family = getProductFamilyById(familyId);
  if (!family) {
    return null;
  }

  const activeTier = getPricingTierById(family.id, tierId);
  if (!activeTier) {
    return null;
  }

  return {
    familyId: family.id,
    stationCode: family.stationCode,
    indexLabel: family.indexLabel,
    title: family.title,
    tagline: family.tagline,
    activeTier,
    serviceCount: family.services.length,
    serviceNames: family.services.map((service) => service.title),
    deliverables: family.deliverables,
    turnaround: family.turnaround,
    startingPriceInr: family.startingPriceInr,
    priceRangeLabel: formatCyclePriceRange(
      activeTier.minPriceInr,
      activeTier.maxPriceInr,
      activeTier.billingCycle
    ),
  };
}

function sanitizeOptionalText(value?: string): string | null {
  if (!value) {
    return null;
  }
  const cleaned = value.replace(/\s+/g, " ").trim();
  return cleaned.length > 0 ? cleaned : null;
}

/** Generates a plain-text, emoji-free WhatsApp inquiry summary requiring zero PII. */
export function buildWhatsAppMessage(
  input: QuotationInput,
  options?: WhatsAppMessageOptions
): string {
  const quotation = calculateQuotation(input);
  const lines: string[] = [
    `Hello ${BRAND_CONFIG.brandName} Team,`,
    "I would like to discuss a project quotation:",
  ];

  const businessType = sanitizeOptionalText(options?.businessType);
  if (businessType) {
    lines.push(`Business Category: ${businessType}`);
  }

  if (quotation.lineItems.length === 0) {
    lines.push("Selected Stations: Custom Consultation");
    lines.push(`Estimated Range: ${quotation.formattedTotalRange}`);
  } else {
    lines.push("Selected Scope:");
    for (const item of quotation.lineItems) {
      if (item.kind === "station" && item.stationCode) {
        lines.push(
          `- [${item.stationCode}] ${item.title} (${item.tierLabel}): ${item.priceRangeLabel}`
        );
      } else {
        lines.push(`- [Add-on] ${item.title}: ${item.priceRangeLabel}`);
      }
    }
    lines.push(`Estimated Range: ${quotation.formattedTotalRange}`);
    lines.push(`Estimated Turnaround: ${quotation.estimatedTurnaround}`);
    if (quotation.comboDiscountApplied && quotation.indicativeComboRangeInr) {
      lines.push(
        `Studio Combo Note: Multi-station selection qualifies for an indicative combo range of ${quotation.indicativeComboRangeInr.formattedRange}.`
      );
    }
  }

  const projectNote = sanitizeOptionalText(options?.note);
  if (projectNote) {
    lines.push(`Project Note: ${projectNote}`);
  }

  lines.push("Please share the next steps and timeline confirmation.");
  return lines.join("\n");
}

/** Constructs an encoded wa.me inquiry URL targeting the verified studio WhatsApp number. */
export function buildWhatsAppInquiryUrl(
  input: QuotationInput,
  options?: WhatsAppMessageOptions
): string {
  const message = buildWhatsAppMessage(input, options);
  return `${BRAND_CONFIG.whatsappBaseUrl}?text=${encodeURIComponent(message)}`;
}
