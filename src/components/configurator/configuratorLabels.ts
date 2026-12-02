import type { ProductFamilyId } from "@/data/services";

export const FRIENDLY_FAMILY_TITLES: Readonly<Record<ProductFamilyId, string>> = {
  "web-digital-menus": "Websites & QR Menus",
  "nfc-smart-cards": "NFC Smart Cards",
  "brand-print-identity": "Logo & Visiting Cards",
  "local-growth-listings": "Google Business & Local Growth",
  "digital-invites-creatives": "Digital Wedding Invites & Creatives",
};

export const FRIENDLY_FAMILY_DESCRIPTIONS: Readonly<Record<ProductFamilyId, string>> = {
  "web-digital-menus": "Fast business site or touchless restaurant QR menu",
  "nfc-smart-cards": "Tap-to-share business card for Android & iPhone",
  "brand-print-identity": "Custom vector logo and print-ready visiting cards",
  "local-growth-listings": "Google Maps ranking, local directories & WhatsApp catalog",
  "digital-invites-creatives": "WhatsApp wedding invites with RSVP & festive social posts",
};

export const FRIENDLY_TIER_LABELS: Readonly<Record<string, string>> = {
  "web-qr-menu": "QR Menu",
  "web-business-site": "Business Site",
  "web-portal-menu-suite": "Portal + Menu",
  "nfc-single": "1 Smart Card",
  "nfc-review-bundle": "Card + Review Pack",
  "brand-visiting-card": "Visiting Card",
  "brand-logo-only": "Logo Design",
  "brand-identity-suite": "Logo + Card Kit",
  "gbp-setup": "1-Time Setup",
  "gbp-monthly": "Monthly SEO",
  "gbp-annual": "Yearly Plan",
  "listings-catalogue-starter": "Listings + WhatsApp",
  "growth-complete-annual": "Full Yearly Growth",
  "creatives-social-pack": "Social Posts",
  "creatives-wedding-invite": "Wedding Invite",
  "creatives-full-campaign": "Invite + Social Pack",
};

export const FRIENDLY_ADDON_COPY: Readonly<
  Record<string, { readonly label: string; readonly hint: string }>
> = {
  "priority-24h-express": {
    label: "Priority 24h Delivery",
    hint: "Faster 24-48 hour turnaround",
  },
  "multi-card-team-pack": {
    label: "Extra Team NFC Cards",
    hint: "4-5 extra tap cards for your staff",
  },
  "monthly-gbp-maintenance": {
    label: "Monthly Google Rank Care",
    hint: "Ongoing Google Maps updates & SEO",
  },
};

export function getFriendlyFamilyTitle(
  familyId: ProductFamilyId,
  fallback?: string
): string {
  return FRIENDLY_FAMILY_TITLES[familyId] ?? fallback ?? familyId;
}

export function getFriendlyFamilyDescription(
  familyId: ProductFamilyId,
  fallback?: string
): string {
  return FRIENDLY_FAMILY_DESCRIPTIONS[familyId] ?? fallback ?? "";
}

export function getFriendlyTierLabel(tierId: string, fallback: string): string {
  return FRIENDLY_TIER_LABELS[tierId] ?? fallback;
}

export function getFriendlyAddonLabel(addonId: string, fallback: string): string {
  return FRIENDLY_ADDON_COPY[addonId]?.label ?? fallback;
}

export function getFriendlyAddonHint(addonId: string, fallback: string): string {
  return FRIENDLY_ADDON_COPY[addonId]?.hint ?? fallback;
}
