import { PRODUCT_FAMILY_BY_ID, type ProductFamilyId } from "@/data/services";
import { formatInr } from "@/lib/quotation";

export type ShowcaseChapterKey =
  | "web-digital-menus"
  | "nfc-smart-cards"
  | "local-growth-listings"
  | "brand-invites";

export interface ShowcaseChapterSpec {
  readonly index: number;
  readonly key: ShowcaseChapterKey;
  readonly code: string;
  readonly title: string;
  readonly eyebrow: string;
  readonly summary: string;
  readonly familyIds: readonly ProductFamilyId[];
  readonly startingPriceLabel: string;
  readonly turnaround: string;
  readonly deliverables: readonly {
    readonly label: string;
    readonly priceTag: string;
  }[];
  readonly accentNote: string;
}

const webFamily = PRODUCT_FAMILY_BY_ID["web-digital-menus"];
const nfcFamily = PRODUCT_FAMILY_BY_ID["nfc-smart-cards"];
const localFamily = PRODUCT_FAMILY_BY_ID["local-growth-listings"];
const brandFamily = PRODUCT_FAMILY_BY_ID["brand-print-identity"];
const inviteFamily = PRODUCT_FAMILY_BY_ID["digital-invites-creatives"];

export const SHOWCASE_CHAPTERS: readonly ShowcaseChapterSpec[] = [
  {
    index: 0,
    key: "web-digital-menus",
    code: "CH-01 // WEB + QR",
    title: webFamily.title,
    eyebrow: "Anodized Workstation & Touchless Dining",
    summary: webFamily.tagline,
    familyIds: ["web-digital-menus"],
    startingPriceLabel: `From ${formatInr(webFamily.startingPriceInr)}`,
    turnaround: webFamily.turnaround,
    deliverables: [
      { label: "Responsive Websites & School/Corporate Portals", priceTag: "From ₹4,999" },
      { label: "Zero-Latency Speed, SEO & Free SSL Integration", priceTag: "Included" },
      { label: "QR Code Digital Menu + Printable Acrylic Stand Art", priceTag: "From ₹2,500" },
      { label: "Instant Mobile Updates with Zero App Downloads", priceTag: "24-48h QR" },
    ],
    accentNote: "99.9% Uptime Architecture",
  },
  {
    index: 1,
    key: "nfc-smart-cards",
    code: "CH-02 // NFC HARDWARE",
    title: nfcFamily.title,
    eyebrow: "Contactless Matte-Graphite Tap Identity",
    summary: nfcFamily.tagline,
    familyIds: ["nfc-smart-cards"],
    startingPriceLabel: `From ${formatInr(nfcFamily.startingPriceInr)}`,
    turnaround: nfcFamily.turnaround,
    deliverables: [
      { label: "Tap-to-Share NFC Business & Google Review Card", priceTag: "From ₹699" },
      { label: "Cross-Platform Compatibility (Android & iPhone)", priceTag: "Zero App" },
      { label: "Custom Mobile Bio & Direct WhatsApp Link Hub", priceTag: "Included" },
      { label: "CR80 Matte-Graphite & Brushed Gold Finish", priceTag: "24-48h" },
    ],
    accentNote: "1-Tap Contact Exchange",
  },
  {
    index: 2,
    key: "local-growth-listings",
    code: "CH-03 // MAPS + COMMERCE",
    title: localFamily.title,
    eyebrow: "Google Maps Authority & WhatsApp Storefronts",
    summary: localFamily.tagline,
    familyIds: ["local-growth-listings"],
    startingPriceLabel: `From ${formatInr(localFamily.startingPriceInr)}`,
    turnaround: localFamily.turnaround,
    deliverables: [
      { label: "Google Business Profile 1-Time Setup & Ranking", priceTag: "₹7,000" },
      { label: "Monthly Local SEO Maintenance / Annual Pack", priceTag: "₹1,000/mo | ₹15,000/yr" },
      { label: "JustDial, IndiaMART, Sulekha, TradeIndia & Bing", priceTag: "From ₹999" },
      { label: "WhatsApp Business Catalogue & 1-Click Ordering", priceTag: "From ₹999" },
    ],
    accentNote: "+340% Local Map Visibility",
  },
  {
    index: 3,
    key: "brand-invites",
    code: "CH-04 // IDENTITY + INVITES",
    title: "Brand Identity & Digital Invites",
    eyebrow: "Vector Logos, Print Cards & Luxury E-Invites",
    summary:
      "Complete visual identity paired with WhatsApp-ready wedding invitations and campaign creatives.",
    familyIds: ["brand-print-identity", "digital-invites-creatives"],
    startingPriceLabel: `From ${formatInr(inviteFamily.startingPriceInr)}`,
    turnaround: brandFamily.turnaround,
    deliverables: [
      { label: "Custom Vector Logo Suite (3D & Flat Masters)", priceTag: "From ₹1,500" },
      { label: "CMYK 300 DPI Visiting Cards + Dynamic QR", priceTag: "From ₹500" },
      { label: "Digital Wedding Invites (RSVP + Google Maps Pin)", priceTag: "From ₹599" },
      { label: "High-Converting Social & Festival Creatives", priceTag: "From ₹499" },
    ],
    accentNote: "Print & WhatsApp Ready",
  },
] as const;
