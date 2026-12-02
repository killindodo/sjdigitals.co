import type {
  BillingCycle,
  LegacyServiceId,
  PricingTier,
  ProductFamilyId,
} from "./services.ts";
import { PRODUCT_FAMILIES } from "./services.ts";

export interface QuotationAddon {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly minPriceInr: number;
  readonly maxPriceInr: number;
  readonly billingCycle: BillingCycle;
  readonly pricingNote: string;
  readonly includedServiceIds: readonly LegacyServiceId[];
  readonly acceleratesTurnaround?: boolean;
}

export interface BundleRule {
  readonly id: string;
  readonly minStations: number;
  readonly label: string;
  readonly discountPercentMin: number;
  readonly discountPercentMax: number;
  readonly note: string;
}

export interface BundleRulesConfig {
  readonly minFamiliesForCombo: number;
  readonly rules: readonly BundleRule[];
}

export const PRICING_TIERS: readonly PricingTier[] = PRODUCT_FAMILIES.flatMap(
  (family) => family.tiers
);

export const PRICING_TIERS_BY_FAMILY: Readonly<Record<ProductFamilyId, readonly PricingTier[]>> = {
  "web-digital-menus": PRODUCT_FAMILIES[0].tiers,
  "nfc-smart-cards": PRODUCT_FAMILIES[1].tiers,
  "brand-print-identity": PRODUCT_FAMILIES[2].tiers,
  "local-growth-listings": PRODUCT_FAMILIES[3].tiers,
  "digital-invites-creatives": PRODUCT_FAMILIES[4].tiers,
};

export const QUOTATION_ADDONS: readonly QuotationAddon[] = [
  {
    id: "priority-24h-express",
    label: "Priority 24h Express",
    description: "Dedicated rapid delivery sprint compressing studio turnaround to 24-48 hours.",
    minPriceInr: 1000,
    maxPriceInr: 2500,
    billingCycle: "one-time",
    pricingNote: "Indicative rapid-turnaround sprint estimate (+₹1,000 - ₹2,500)",
    includedServiceIds: [],
    acceleratesTurnaround: true,
  },
  {
    id: "multi-card-team-pack",
    label: "Multi-Card Team Pack",
    description: "Four additional NFC tap-to-share cards configured for staff or multi-desk teams.",
    minPriceInr: 2796,
    maxPriceInr: 3495,
    billingCycle: "one-time",
    pricingNote: "Calculated from ₹699 per additional NFC Smart Card (4-5 extra cards)",
    includedServiceIds: ["nfc-tap-to-share-cards"],
  },
  {
    id: "monthly-gbp-maintenance",
    label: "Monthly GBP Rank Maintenance",
    description: "Ongoing monthly Google Business Profile local SEO updates and ranking care.",
    minPriceInr: 1000,
    maxPriceInr: 1000,
    billingCycle: "monthly",
    pricingNote: "Verified ₹1,000/mo Google Business Profile SEO plan",
    includedServiceIds: ["google-business-profile"],
  },
] as const;

export const BUNDLE_RULES: BundleRulesConfig = {
  minFamiliesForCombo: 2,
  rules: [
    {
      id: "dual-station-combo",
      minStations: 2,
      label: "Multi-Station Studio Combo (2+ Families)",
      discountPercentMin: 5,
      discountPercentMax: 10,
      note: "Selecting 2+ product families qualifies for an indicative 5%-10% studio combo adjustment while keeping every line item itemized.",
    },
    {
      id: "full-studio-combo",
      minStations: 4,
      label: "Full Launch Studio Suite (4+ Families)",
      discountPercentMin: 10,
      discountPercentMax: 15,
      note: "Selecting 4+ product families qualifies for an indicative 10%-15% full-launch studio combo adjustment while keeping every line item itemized.",
    },
  ],
} as const;

export function getPricingTierById(
  familyId: ProductFamilyId,
  tierId?: string
): PricingTier | null {
  const tiers = PRICING_TIERS_BY_FAMILY[familyId];
  if (!tiers || tiers.length === 0) {
    return null;
  }
  if (tierId) {
    const matched = tiers.find((tier) => tier.id === tierId);
    if (matched) {
      return matched;
    }
  }
  return tiers.find((tier) => tier.isDefault) ?? tiers[0];
}

export function getAddonById(addonId: string): QuotationAddon | null {
  return QUOTATION_ADDONS.find((addon) => addon.id === addonId) ?? null;
}

export function resolveBundleRule(stationCount: number): BundleRule | null {
  if (stationCount < BUNDLE_RULES.minFamiliesForCombo) {
    return null;
  }
  const eligible = BUNDLE_RULES.rules
    .filter((rule) => stationCount >= rule.minStations)
    .sort((a, b) => b.minStations - a.minStations);
  return eligible[0] ?? null;
}
