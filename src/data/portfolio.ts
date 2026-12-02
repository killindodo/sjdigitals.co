import type { ProductFamilyId } from "./services.ts";

export type PortfolioMediaType = "video" | "image" | "web" | "showcase";

export interface PortfolioItemBase {
  readonly id: string;
  readonly title: string;
  readonly category: string;
  readonly familyId: ProductFamilyId;
  readonly mediaType: PortfolioMediaType;
  readonly summary: string;
  readonly highlights: readonly string[];
  readonly featured: boolean;
  readonly liveUrl?: string;
  readonly videoSrc?: string;
  readonly fallbackVideoSrc?: string;
  readonly poster?: string;
  readonly fallbackPoster?: string;
  readonly imageSrc?: string;
  readonly fallbackImageSrc?: string;
}

export interface PortfolioVideoItem extends PortfolioItemBase {
  readonly mediaType: "video";
  readonly videoSrc: string;
  readonly poster: string;
}

export type PortfolioShowcaseItem = PortfolioItemBase & {
  readonly mediaType: "image" | "web" | "showcase";
};

export type PortfolioItem = PortfolioVideoItem | PortfolioShowcaseItem;

export const PORTFOLIO_ITEMS: readonly PortfolioItem[] = [
  {
    id: "suryajyoti-3d-motion-logo",
    title: "Suryajyoti 3D Motion Logo Reveal",
    category: "3D Motion & Brand Identity",
    familyId: "brand-print-identity",
    mediaType: "video",
    summary:
      "Metallic 3D emblem animation engineered for brand introductions, digital reels, and header loops.",
    highlights: ["MP4 motion master", "WebP poster optimization", "Brand intro loop"],
    featured: true,
    videoSrc: "/media/samplelogo2.mp4",
    poster: "/media/samplelogo2-poster.webp",
    fallbackPoster: "/media/samplelogo2-poster.jpg",
  },
  {
    id: "architectural-copper-gold-sun",
    title: "Architectural Copper-Gold Sun Emblem",
    category: "3D Motion & Visual Emblem",
    familyId: "brand-print-identity",
    mediaType: "video",
    summary:
      "Specular copper-gold sun emblem rendered for high-contrast architectural identity showcases.",
    highlights: ["Web-compressed MP4 stream", "Full-resolution MP4 fallback", "Custom 3D lighting"],
    featured: true,
    videoSrc: "/media/samplesj-web.mp4",
    fallbackVideoSrc: "/media/samplesj.mp4",
    poster: "/media/samplesj-web-poster.webp",
    fallbackPoster: "/media/samplesj-poster.webp",
  },
  {
    id: "complete-brand-identity-system",
    title: "Complete Brand Identity System",
    category: "Brand & Print Identity",
    familyId: "brand-print-identity",
    mediaType: "image",
    summary:
      "Full lockup system pairing vector typography, primary emblem, and print-ready color specifications.",
    highlights: ["Vector logo suite", "CMYK print consistency", "Social lockup kit"],
    featured: true,
    imageSrc: "/media/fulllogo-with-bg.webp",
    fallbackImageSrc: "/media/fulllogo-with-bg.png",
  },
  {
    id: "indian-central-school-portal",
    title: "Indian Central School, Gaya",
    category: "School Website",
    familyId: "web-digital-menus",
    mediaType: "web",
    summary:
      "Official school website for admissions, academics, notice boards, and parent updates.",
    highlights: ["Admissions & notice board", "Fast mobile browsing", "Live on icsgayaji.org"],
    featured: true,
    liveUrl: "https://icsgayaji.org",
    imageSrc: "/media/work-icsgayaji.webp",
  },
  {
    id: "shivshakti-seva-foundation",
    title: "Shivshakti Seva Foundation",
    category: "NGO & Foundation Portal",
    familyId: "web-digital-menus",
    mediaType: "web",
    summary:
      "Bilingual Hindi and English foundation portal for relief drives, campaigns, and volunteers.",
    highlights: ["Hindi & English support", "Relief & campaign updates", "Live custom domain"],
    featured: true,
    liveUrl: "https://shivshaktisevafoundation.in",
    imageSrc: "/media/work-shivshakti.webp",
  },
  {
    id: "chandrawati-enterprises-hub",
    title: "Chandrawati Enterprises Corporate Hub",
    category: "Corporate Business Website",
    familyId: "web-digital-menus",
    mediaType: "web",
    summary:
      "Corporate workforce site built for service clarity, client trust, and direct enquiries.",
    highlights: ["Enquiry-ready layout", "Mobile-first design", "Live Vercel hosting"],
    featured: true,
    liveUrl: "https://chandrawatienterprises.vercel.app",
    imageSrc: "/media/work-chandrawati.webp",
  },
  {
    id: "engineering-portfolio",
    title: "Engineering Portfolio",
    category: "Developer & Studio Showcase",
    familyId: "web-digital-menus",
    mediaType: "web",
    summary:
      "Interactive technical portfolio highlighting clean frontend craftsmanship and verified shipped builds.",
    highlights: ["Zero-bloat static speed", "Structured case studies", "GitHub Pages live host"],
    featured: true,
    liveUrl: "https://killindodo.github.io/portfolio",
  },
  {
    id: "smart-nfc-visiting-card",
    title: "Smart NFC Visiting Card",
    category: "NFC Smart Cards",
    familyId: "nfc-smart-cards",
    mediaType: "showcase",
    summary:
      "Tap-to-share business card paired with a mobile bio hub and instant contact card download.",
    highlights: ["Android & iPhone NFC", "Custom link hub", "Zero app install needed"],
    featured: true,
  },
  {
    id: "royal-whatsapp-wedding-invite",
    title: "Royal WhatsApp Wedding Invite",
    category: "Digital Invites & Creatives",
    familyId: "digital-invites-creatives",
    mediaType: "showcase",
    summary:
      "WhatsApp-ready wedding invitation featuring royal typography, interactive RSVP, and venue map directions.",
    highlights: ["WhatsApp share format", "Interactive RSVP flow", "Google Maps venue pin"],
    featured: true,
  },
  {
    id: "google-business-profile-domination",
    title: "Google Business Profile Domination",
    category: "Local Growth & Listings",
    familyId: "local-growth-listings",
    mediaType: "showcase",
    summary:
      "Local search visibility overhaul combining Google Maps optimization, directory citations, and review funnels.",
    highlights: ["Local pack optimization", "Directory citations", "Review growth workflow"],
    featured: true,
  },
  {
    id: "contactless-qr-restaurant-menu",
    title: "Contactless QR Restaurant Menu",
    category: "Web & Digital Menus",
    familyId: "web-digital-menus",
    mediaType: "showcase",
    summary:
      "Instant mobile dining menu linked with custom printable acrylic table QR standees.",
    highlights: ["Fast mobile menu", "Printable acrylic QR art", "Live item updates"],
    featured: true,
  },
] as const;

function isVideoItem(item: PortfolioItem): item is PortfolioVideoItem {
  return item.mediaType === "video";
}

function isFeaturedShowcaseItem(item: PortfolioItem): item is PortfolioShowcaseItem {
  return item.featured && item.mediaType !== "video";
}

export const videoItems: readonly PortfolioVideoItem[] = PORTFOLIO_ITEMS.filter(isVideoItem);

export const featuredItems: readonly PortfolioShowcaseItem[] =
  PORTFOLIO_ITEMS.filter(isFeaturedShowcaseItem);
