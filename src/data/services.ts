export type ProductFamilyId =
  | "web-digital-menus"
  | "nfc-smart-cards"
  | "brand-print-identity"
  | "local-growth-listings"
  | "digital-invites-creatives";

export type LegacyServiceId =
  | "website-design-development"
  | "qr-code-digital-menu"
  | "nfc-tap-to-share-cards"
  | "logo-design"
  | "visiting-card-design"
  | "google-business-profile"
  | "business-listing-setup"
  | "whatsapp-business-catalogue"
  | "digital-wedding-invitations"
  | "social-media-creatives";

export type StudioIconName =
  | "Globe"
  | "Nfc"
  | "PenTool"
  | "MapPin"
  | "MailOpen";

export type BillingCycle = "one-time" | "monthly" | "annual";

export interface BlueprintCoords {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface TurnaroundDays {
  readonly min: number;
  readonly max: number;
}

export interface ServiceItem {
  readonly id: LegacyServiceId;
  readonly familyId: ProductFamilyId;
  readonly title: string;
  readonly startingPriceInr: number;
  readonly priceLabel: string;
  readonly summary: string;
  readonly bullets: readonly string[];
}

export interface PricingTier {
  readonly id: string;
  readonly familyId: ProductFamilyId;
  readonly label: string;
  readonly description: string;
  readonly minPriceInr: number;
  readonly maxPriceInr: number;
  readonly billingCycle: BillingCycle;
  readonly priceNote?: string;
  readonly includedServiceIds: readonly LegacyServiceId[];
  readonly isDefault?: boolean;
}

export interface ProductFamily {
  readonly id: ProductFamilyId;
  readonly slug: ProductFamilyId;
  readonly indexLabel: "01" | "02" | "03" | "04" | "05";
  readonly title: string;
  readonly tagline: string;
  readonly stationCode: "STN-01" | "STN-02" | "STN-03" | "STN-04" | "STN-05";
  readonly blueprintCoords: BlueprintCoords;
  readonly turnaround: string;
  readonly turnaroundDays: TurnaroundDays;
  readonly startingPriceInr: number;
  readonly maxEstimateInr: number;
  readonly deliverables: readonly string[];
  readonly services: readonly ServiceItem[];
  readonly tiers: readonly PricingTier[];
  readonly iconName: StudioIconName;
}

export const PRODUCT_FAMILIES: readonly ProductFamily[] = [
  {
    id: "web-digital-menus",
    slug: "web-digital-menus",
    indexLabel: "01",
    title: "Web & Digital Menus",
    tagline: "Fast business websites, institutional portals, and mobile QR menus.",
    stationCode: "STN-01",
    blueprintCoords: { x: 48, y: 48, width: 276, height: 210 },
    turnaround: "3-7 days",
    turnaroundDays: { min: 3, max: 7 },
    startingPriceInr: 2500,
    maxEstimateInr: 19999,
    deliverables: [
      "Responsive mobile-first website or institutional portal",
      "Zero-latency build with technical SEO and free SSL setup",
      "Hosted QR code digital menu with printable acrylic art",
      "Custom domain connection and launch verification",
    ],
    services: [
      {
        id: "website-design-development",
        familyId: "web-digital-menus",
        title: "Website Design & Development",
        startingPriceInr: 4999,
        priceLabel: "From ₹4,999",
        summary:
          "Responsive websites, school and corporate portals engineered for speed, SEO, and custom domain readiness.",
        bullets: [
          "Responsive websites tailored for local businesses and enterprises",
          "School and corporate portals with clean information architecture",
          "Zero-latency loading speed and foundational technical SEO",
          "Free SSL certificate and custom domain integration included",
        ],
      },
      {
        id: "qr-code-digital-menu",
        familyId: "web-digital-menus",
        title: "QR Code Digital Menu",
        startingPriceInr: 2500,
        priceLabel: "From ₹2,500",
        summary:
          "Contactless mobile menu hosted online, paired with print-ready QR acrylic standee artwork.",
        bullets: [
          "Mobile-optimized hosted digital menu with clean category browsing",
          "Printable QR acrylic standee artwork ready for table display",
          "Instant dish and price edits without reprinting physical cards",
        ],
      },
    ],
    tiers: [
      {
        id: "web-qr-menu",
        familyId: "web-digital-menus",
        label: "QR Code Digital Menu",
        description: "Hosted contactless mobile menu plus printable QR acrylic standee art.",
        minPriceInr: 2500,
        maxPriceInr: 4500,
        billingCycle: "one-time",
        includedServiceIds: ["qr-code-digital-menu"],
      },
      {
        id: "web-business-site",
        familyId: "web-digital-menus",
        label: "Website Design & Development",
        description: "Responsive business website or school/corporate portal with SSL and domain integration.",
        minPriceInr: 4999,
        maxPriceInr: 14999,
        billingCycle: "one-time",
        includedServiceIds: ["website-design-development"],
        isDefault: true,
      },
      {
        id: "web-portal-menu-suite",
        familyId: "web-digital-menus",
        label: "Website + QR Menu Suite",
        description: "Combined responsive website launch and hosted QR Code Digital Menu package.",
        minPriceInr: 7499,
        maxPriceInr: 19999,
        billingCycle: "one-time",
        includedServiceIds: ["website-design-development", "qr-code-digital-menu"],
      },
    ],
    iconName: "Globe",
  },
  {
    id: "nfc-smart-cards",
    slug: "nfc-smart-cards",
    indexLabel: "02",
    title: "NFC Smart Cards",
    tagline: "Tap-to-share physical cards linked to your live bio and review hub.",
    stationCode: "STN-02",
    blueprintCoords: { x: 348, y: 48, width: 264, height: 210 },
    turnaround: "2-4 days",
    turnaroundDays: { min: 2, max: 4 },
    startingPriceInr: 699,
    maxEstimateInr: 3499,
    deliverables: [
      "Android and iPhone tap-to-share NFC card hardware",
      "Custom digital bio and Google review link hub",
      "Zero-app browser experience with QR backup code",
    ],
    services: [
      {
        id: "nfc-tap-to-share-cards",
        familyId: "nfc-smart-cards",
        title: "Tap-to-Share Business & Review Cards",
        startingPriceInr: 699,
        priceLabel: "From ₹699",
        summary:
          "Smart NFC business and review cards compatible with Android and iPhone with no app needed.",
        bullets: [
          "Instant Android and iPhone tap-to-share NFC functionality",
          "Custom digital bio page or direct Google review link hub",
          "Works natively in mobile browsers with no app required",
        ],
      },
    ],
    tiers: [
      {
        id: "nfc-single",
        familyId: "nfc-smart-cards",
        label: "Single Smart Card + Bio Hub",
        description: "One custom NFC tap-to-share business or Google review card with live link hub.",
        minPriceInr: 699,
        maxPriceInr: 1299,
        billingCycle: "one-time",
        includedServiceIds: ["nfc-tap-to-share-cards"],
        isDefault: true,
      },
      {
        id: "nfc-review-bundle",
        familyId: "nfc-smart-cards",
        label: "Business + Counter Review Pack",
        description: "Multi-surface tap-to-share business card paired with counter Google review card setup.",
        minPriceInr: 1499,
        maxPriceInr: 3499,
        billingCycle: "one-time",
        includedServiceIds: ["nfc-tap-to-share-cards"],
      },
    ],
    iconName: "Nfc",
  },
  {
    id: "brand-print-identity",
    slug: "brand-print-identity",
    indexLabel: "03",
    title: "Brand & Print Identity",
    tagline: "Vector logo systems and CMYK 300 DPI print-ready stationery.",
    stationCode: "STN-03",
    blueprintCoords: { x: 636, y: 48, width: 276, height: 210 },
    turnaround: "2-4 days",
    turnaroundDays: { min: 2, max: 4 },
    startingPriceInr: 500,
    maxEstimateInr: 4500,
    deliverables: [
      "Scalable vector logo source files in 3D and flat styles",
      "Social profile, cover, and watermark brand export formats",
      "CMYK 300 DPI visiting card print layouts with dynamic QR",
    ],
    services: [
      {
        id: "logo-design",
        familyId: "brand-print-identity",
        title: "Logo Design",
        startingPriceInr: 1500,
        priceLabel: "From ₹1,500",
        summary:
          "Precision brand mark design delivered with vector masters, 3D and flat variations, and social kits.",
        bullets: [
          "High-resolution vector files for print and digital scaling",
          "3D metallic and clean flat conceptual directions",
          "Sized social media avatar, cover, and icon formats",
        ],
      },
      {
        id: "visiting-card-design",
        familyId: "brand-print-identity",
        title: "Visiting Card Design",
        startingPriceInr: 500,
        priceLabel: "From ₹500",
        summary:
          "Print-calibrated CMYK 300 DPI visiting card layouts with dynamic QR code integration.",
        bullets: [
          "CMYK 300 DPI print-ready files with accurate bleed marks",
          "Embedded dynamic QR code for instant contact saving",
          "Matte and glossy finish layout variants",
        ],
      },
    ],
    tiers: [
      {
        id: "brand-visiting-card",
        familyId: "brand-print-identity",
        label: "Visiting Card Design",
        description: "CMYK 300 DPI print-ready matte and glossy layouts with dynamic QR code.",
        minPriceInr: 500,
        maxPriceInr: 999,
        billingCycle: "one-time",
        includedServiceIds: ["visiting-card-design"],
      },
      {
        id: "brand-logo-only",
        familyId: "brand-print-identity",
        label: "Logo Design Pack",
        description: "High-res vector files, 3D and flat brand concepts, and social media formats.",
        minPriceInr: 1500,
        maxPriceInr: 3500,
        billingCycle: "one-time",
        includedServiceIds: ["logo-design"],
      },
      {
        id: "brand-identity-suite",
        familyId: "brand-print-identity",
        label: "Logo + Visiting Card Kit",
        description: "Complete vector logo identity paired with CMYK 300 DPI visiting card print files.",
        minPriceInr: 2000,
        maxPriceInr: 4500,
        billingCycle: "one-time",
        includedServiceIds: ["logo-design", "visiting-card-design"],
        isDefault: true,
      },
    ],
    iconName: "PenTool",
  },
  {
    id: "local-growth-listings",
    slug: "local-growth-listings",
    indexLabel: "04",
    title: "Local Growth & Listings",
    tagline: "Google Maps visibility, Indian B2B directories, and WhatsApp commerce.",
    stationCode: "STN-04",
    blueprintCoords: { x: 48, y: 288, width: 420, height: 224 },
    turnaround: "3-7 days",
    turnaroundDays: { min: 3, max: 7 },
    startingPriceInr: 999,
    maxEstimateInr: 17998,
    deliverables: [
      "Google Business Profile audit, categories, and map optimization",
      "Verified directory citations on JustDial, IndiaMART, Sulekha, TradeIndia, Bing",
      "WhatsApp Business product catalogue with 1-click customer ordering",
    ],
    services: [
      {
        id: "google-business-profile",
        familyId: "local-growth-listings",
        title: "Google Business Profile Optimization",
        startingPriceInr: 7000,
        priceLabel: "₹7,000 setup | ₹1,000/mo | ₹15,000/yr",
        summary:
          "Local search optimization on Google Maps with 1-time setup, monthly rank SEO, or annual management.",
        bullets: [
          "₹7,000 1-time complete profile setup, verification, and local keyword tuning",
          "₹1,000/mo ongoing local SEO updates, media posts, and ranking maintenance",
          "₹15,000 annual plan covering full-year Google Business Profile growth",
        ],
      },
      {
        id: "business-listing-setup",
        familyId: "local-growth-listings",
        title: "Business Listing Setup",
        startingPriceInr: 999,
        priceLabel: "From ₹999",
        summary:
          "Consistent business directory setup across India's high-intent discovery portals and Bing.",
        bullets: [
          "Profile setup and verification on JustDial and IndiaMART",
          "Directory submissions for Sulekha, TradeIndia, and Bing Places",
          "Unified business name, address, phone, and category mapping",
        ],
      },
      {
        id: "whatsapp-business-catalogue",
        familyId: "local-growth-listings",
        title: "WhatsApp Business Catalogue",
        startingPriceInr: 999,
        priceLabel: "From ₹999",
        summary:
          "Structured WhatsApp storefront with categorized product cards and direct 1-click ordering.",
        bullets: [
          "Formatted product cards with specs and transparent pricing",
          "Logical price categories for quick buyer navigation",
          "1-click WhatsApp cart and ordering inquiry flow",
        ],
      },
    ],
    tiers: [
      {
        id: "gbp-setup",
        familyId: "local-growth-listings",
        label: "GBP 1-Time Setup",
        description: "Complete 1-time Google Business Profile optimization and category verification.",
        minPriceInr: 7000,
        maxPriceInr: 7000,
        billingCycle: "one-time",
        priceNote: "₹7,000 1-time setup",
        includedServiceIds: ["google-business-profile"],
        isDefault: true,
      },
      {
        id: "gbp-monthly",
        familyId: "local-growth-listings",
        label: "GBP Monthly SEO",
        description: "Recurring monthly local SEO signals, posting, and Maps ranking care.",
        minPriceInr: 1000,
        maxPriceInr: 1000,
        billingCycle: "monthly",
        priceNote: "₹1,000/mo",
        includedServiceIds: ["google-business-profile"],
      },
      {
        id: "gbp-annual",
        familyId: "local-growth-listings",
        label: "GBP Annual Plan",
        description: "Full-year Google Business Profile optimization and ongoing local rank management.",
        minPriceInr: 15000,
        maxPriceInr: 15000,
        billingCycle: "annual",
        priceNote: "₹15,000 annual plan",
        includedServiceIds: ["google-business-profile"],
      },
      {
        id: "listings-catalogue-starter",
        familyId: "local-growth-listings",
        label: "Directory Listings + WhatsApp Catalogue",
        description: "JustDial, IndiaMART, Sulekha, TradeIndia, Bing setup plus WhatsApp Catalogue.",
        minPriceInr: 1998,
        maxPriceInr: 2999,
        billingCycle: "one-time",
        includedServiceIds: ["business-listing-setup", "whatsapp-business-catalogue"],
      },
      {
        id: "growth-complete-annual",
        familyId: "local-growth-listings",
        label: "Complete Annual Growth + Listings",
        description: "GBP Annual Plan combined with Business Listing Setup and WhatsApp Catalogue.",
        minPriceInr: 16998,
        maxPriceInr: 17998,
        billingCycle: "annual",
        priceNote: "GBP Annual ₹15,000 + Listings & Catalogue",
        includedServiceIds: [
          "google-business-profile",
          "business-listing-setup",
          "whatsapp-business-catalogue",
        ],
      },
    ],
    iconName: "MapPin",
  },
  {
    id: "digital-invites-creatives",
    slug: "digital-invites-creatives",
    indexLabel: "05",
    title: "Digital Invites & Creatives",
    tagline: "Interactive WhatsApp wedding invitations and high-converting campaign creatives.",
    stationCode: "STN-05",
    blueprintCoords: { x: 492, y: 288, width: 420, height: 224 },
    turnaround: "24-48 hours",
    turnaroundDays: { min: 1, max: 2 },
    startingPriceInr: 499,
    maxEstimateInr: 2999,
    deliverables: [
      "Royal or modern WhatsApp-ready digital wedding invitations",
      "Interactive RSVP flow and direct Google Maps venue navigation",
      "High-converting ad banners, festival posts, story and reel covers",
    ],
    services: [
      {
        id: "digital-wedding-invitations",
        familyId: "digital-invites-creatives",
        title: "Digital Wedding Invitations",
        startingPriceInr: 599,
        priceLabel: "From ₹599",
        summary:
          "Royal and modern WhatsApp-shareable wedding invitations with interactive RSVP and venue maps.",
        bullets: [
          "Royal heritage and modern minimalist WhatsApp theme options",
          "Interactive RSVP confirmation flow for accurate guest headcount",
          "Direct Google Maps venue pin and navigation links",
        ],
      },
      {
        id: "social-media-creatives",
        familyId: "digital-invites-creatives",
        title: "Social Media Creatives",
        startingPriceInr: 499,
        priceLabel: "From ₹499",
        summary:
          "Conversion-focused social ad banners, festival creatives, and story/post/reel cover sets.",
        bullets: [
          "High-converting promotional ad banners for Meta and WhatsApp",
          "Custom branded festival and seasonal campaign posts",
          "Matched story, square feed post, and reel cover dimensions",
        ],
      },
    ],
    tiers: [
      {
        id: "creatives-social-pack",
        familyId: "digital-invites-creatives",
        label: "Social Media Creatives",
        description: "Ad banners, festival posts, and matched story, post, and reel cover graphics.",
        minPriceInr: 499,
        maxPriceInr: 1499,
        billingCycle: "one-time",
        includedServiceIds: ["social-media-creatives"],
      },
      {
        id: "creatives-wedding-invite",
        familyId: "digital-invites-creatives",
        label: "Digital Wedding Invitation",
        description: "Royal or modern WhatsApp theme invite with interactive RSVP and Google Maps.",
        minPriceInr: 599,
        maxPriceInr: 1999,
        billingCycle: "one-time",
        includedServiceIds: ["digital-wedding-invitations"],
        isDefault: true,
      },
      {
        id: "creatives-full-campaign",
        familyId: "digital-invites-creatives",
        label: "Invite + Social Campaign Pack",
        description: "Interactive digital wedding invite paired with custom social creative formats.",
        minPriceInr: 1098,
        maxPriceInr: 2999,
        billingCycle: "one-time",
        includedServiceIds: ["digital-wedding-invitations", "social-media-creatives"],
      },
    ],
    iconName: "MailOpen",
  },
] as const;

export const PRODUCT_FAMILY_BY_ID: Readonly<Record<ProductFamilyId, ProductFamily>> = {
  "web-digital-menus": PRODUCT_FAMILIES[0],
  "nfc-smart-cards": PRODUCT_FAMILIES[1],
  "brand-print-identity": PRODUCT_FAMILIES[2],
  "local-growth-listings": PRODUCT_FAMILIES[3],
  "digital-invites-creatives": PRODUCT_FAMILIES[4],
};

export function getProductFamilyById(familyId: string): ProductFamily | null {
  if (Object.prototype.hasOwnProperty.call(PRODUCT_FAMILY_BY_ID, familyId)) {
    return PRODUCT_FAMILY_BY_ID[familyId as ProductFamilyId];
  }
  return null;
}
