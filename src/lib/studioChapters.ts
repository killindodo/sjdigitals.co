import { PRODUCT_FAMILY_BY_ID, type ProductFamilyId } from "@/data/services";
import { formatInr } from "@/lib/quotation";

export type ShowroomChapterKey = ProductFamilyId;

export interface ShowroomDeliverable {
  readonly label: string;
  readonly priceTag: string;
}

export interface ShowcaseChapterSpec {
  readonly index: number;
  readonly key: ShowroomChapterKey;
  readonly familyId: ProductFamilyId;
  readonly counterLabel: string;
  readonly code: string;
  readonly title: string;
  readonly eyebrow: string;
  readonly summary: string;
  readonly familyIds: readonly ProductFamilyId[];
  readonly startingPriceLabel: string;
  readonly turnaround: string;
  readonly deliverables: readonly ShowroomDeliverable[];
  readonly previewImage: string;
  readonly previewAlt: string;
}

const webFamily = PRODUCT_FAMILY_BY_ID["web-digital-menus"];
const nfcFamily = PRODUCT_FAMILY_BY_ID["nfc-smart-cards"];
const brandFamily = PRODUCT_FAMILY_BY_ID["brand-print-identity"];
const localFamily = PRODUCT_FAMILY_BY_ID["local-growth-listings"];
const inviteFamily = PRODUCT_FAMILY_BY_ID["digital-invites-creatives"];

export const SHOWCASE_CHAPTERS: readonly ShowcaseChapterSpec[] = [
  {
    index: 0,
    key: "web-digital-menus",
    familyId: "web-digital-menus",
    counterLabel: "01 / 05",
    code: "01 / 05",
    title: "Websites & QR Digital Menus",
    eyebrow: "Web Systems & Touchless Menus",
    summary:
      "Fast responsive websites, school & corporate portals, and scan-ready QR menus with printable standees.",
    familyIds: ["web-digital-menus"],
    startingPriceLabel: `From ${formatInr(webFamily.startingPriceInr)}`,
    turnaround: webFamily.turnaround,
    deliverables: [
      { label: "QR Code Digital Menu + Printable Stand", priceTag: "From ₹2,500" },
      { label: "Responsive Business Website + Free SSL", priceTag: "From ₹4,999" },
      { label: "Portal + Digital Menu Complete Suite", priceTag: "From ₹7,499" },
    ],
    previewImage: "/textures/web-screen-ui.webp",
    previewAlt: "Suryajyoti Digitals responsive web dashboard and QR digital menu preview",
  },
  {
    index: 1,
    key: "nfc-smart-cards",
    familyId: "nfc-smart-cards",
    counterLabel: "02 / 05",
    code: "02 / 05",
    title: "NFC Smart Cards",
    eyebrow: "Contactless Tap Hardware",
    summary:
      "Matte anodized-graphite tap-to-share business and Google review cards built for Android and iPhone.",
    familyIds: ["nfc-smart-cards"],
    startingPriceLabel: `From ${formatInr(nfcFamily.startingPriceInr)}`,
    turnaround: nfcFamily.turnaround,
    deliverables: [
      { label: "Single Smart Card + Live Bio Hub", priceTag: "From ₹699" },
      { label: "Business + Google Review Tap Pack", priceTag: "From ₹1,499" },
      { label: "Zero App Required on Android & iOS", priceTag: "Included" },
    ],
    previewImage: "/textures/nfc-card-front.webp",
    previewAlt: "Suryajyoti Digitals matte graphite and gold NFC smart card",
  },
  {
    index: 2,
    key: "brand-print-identity",
    familyId: "brand-print-identity",
    counterLabel: "03 / 05",
    code: "03 / 05",
    title: "Logo & Visiting Cards",
    eyebrow: "Brand & Print Identity",
    summary:
      "Custom vector brand marks paired with CMYK 300 DPI print-ready visiting cards and dynamic QR codes.",
    familyIds: ["brand-print-identity"],
    startingPriceLabel: `From ${formatInr(brandFamily.startingPriceInr)}`,
    turnaround: brandFamily.turnaround,
    deliverables: [
      { label: "CMYK 300 DPI Visiting Card + QR", priceTag: "From ₹500" },
      { label: "Custom Vector Logo (3D & Flat)", priceTag: "From ₹1,500" },
      { label: "Logo + Visiting Card Kit", priceTag: "From ₹2,000" },
    ],
    previewImage: "/media/sjlogo.webp",
    previewAlt: "Suryajyoti Digitals vector brand emblem and print identity",
  },
  {
    index: 3,
    key: "local-growth-listings",
    familyId: "local-growth-listings",
    counterLabel: "04 / 05",
    code: "04 / 05",
    title: "Google Business & Local Growth",
    eyebrow: "Maps SEO & WhatsApp Commerce",
    summary:
      "Rank higher on Google Maps, sync directory citations, and launch a 1-click WhatsApp product catalog.",
    familyIds: ["local-growth-listings"],
    startingPriceLabel: `From ${formatInr(localFamily.startingPriceInr)}`,
    turnaround: localFamily.turnaround,
    deliverables: [
      { label: "Listings & WhatsApp Business Catalog", priceTag: "From ₹999" },
      { label: "Google Business Profile 1-Time Setup", priceTag: "₹7,000" },
      { label: "Monthly Local SEO / Annual Growth", priceTag: "₹1,000/mo | ₹15,000/yr" },
    ],
    previewImage: "/textures/gbp-card-ui.webp",
    previewAlt: "Suryajyoti Digitals 5.0-star Google Business Profile card",
  },
  {
    index: 4,
    key: "digital-invites-creatives",
    familyId: "digital-invites-creatives",
    counterLabel: "05 / 05",
    code: "05 / 05",
    title: "Digital Wedding Invites & Creatives",
    eyebrow: "Royal E-Invites & Social Posts",
    summary:
      "WhatsApp-ready royal wedding invitations with interactive RSVP & Maps pins, plus festive campaign posts.",
    familyIds: ["digital-invites-creatives"],
    startingPriceLabel: `From ${formatInr(inviteFamily.startingPriceInr)}`,
    turnaround: inviteFamily.turnaround,
    deliverables: [
      { label: "High-Converting Social & Festival Posts", priceTag: "From ₹499" },
      { label: "Digital Wedding Invite + RSVP & Map", priceTag: "From ₹599" },
      { label: "Invite + Social Campaign Pack", priceTag: "From ₹1,098" },
    ],
    previewImage: "/textures/invite-card-art.webp",
    previewAlt: "Luxury Indian digital wedding invitation card artwork",
  },
] as const;

export const SHOWROOM_CHAPTERS = SHOWCASE_CHAPTERS;
