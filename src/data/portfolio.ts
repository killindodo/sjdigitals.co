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
    id: "royal-engagement-video-card",
    title: "Royal Engagement Video Card",
    category: "Canva Pro Motion Video Invite",
    familyId: "digital-invites-creatives",
    mediaType: "video",
    summary:
      "Animated watercolor floral Indian engagement & wedding video card produced with Canva Pro for full-screen WhatsApp sharing.",
    highlights: ["15s Canva Pro MP4", "Audio + motion reveal", "WhatsApp 1080p export"],
    featured: true,
    videoSrc: "/media/canva-pro-wedding-video.mp4",
    poster: "/media/canva-pro-wedding-video.webp",
  },
  {
    id: "mise-films-logo",
    title: "Mise Films Pvt Ltd Logo",
    category: "Brand & Print Identity",
    familyId: "brand-print-identity",
    mediaType: "image",
    summary:
      "Official scenic film-strip brand mark crafted with owner consent for film production house misefilms.in.",
    highlights: ["Owner-consented mark", "Print & digital master", "Saved on killind0d0 GitHub"],
    featured: true,
    liveUrl: "https://www.misefilms.in",
    imageSrc: "/media/logo-misefilms.webp",
  },
  {
    id: "shivshakti-seva-logo",
    title: "Shivshakti Seva Foundation Crest",
    category: "Brand & Print Identity",
    familyId: "brand-print-identity",
    mediaType: "image",
    summary:
      "Official sacred lotus, diya, and trishul crest designed with owner consent for bilingual humanitarian portal.",
    highlights: ["Owner-consented seal", "Transparent 4K emblem", "Saved on killind0d0 GitHub"],
    featured: true,
    liveUrl: "https://shivshaktisevafoundation.in",
    imageSrc: "/media/logo-shivshakti.webp",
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
    id: "mise-films-studio",
    title: "Mise Films Pvt Ltd",
    category: "Film & Production Studio Website",
    familyId: "web-digital-menus",
    mediaType: "web",
    summary:
      "Cinematic production studio website built for storytelling reels, BTS showcases, and client bookings.",
    highlights: ["Editorial motion aesthetic", "Custom audio & reel flow", "Live on misefilms.in"],
    featured: true,
    liveUrl: "https://www.misefilms.in",
    imageSrc: "/media/work-misefilms.webp",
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
    imageSrc: "/media/work-portfolio.webp",
  },
  {
    id: "smart-nfc-visiting-card",
    title: "Smart NFC & Video Visiting Card",
    category: "NFC Smart Cards",
    familyId: "nfc-smart-cards",
    mediaType: "showcase",
    summary:
      "Canva Pro luxury matte brass NFC visiting card paired with an instant smartphone video intro bio hub.",
    highlights: ["Android & iPhone NFC", "Video intro profile", "Zero app install needed"],
    featured: true,
    imageSrc: "/media/canva-pro-videocard-nfc.webp",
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
    imageSrc: "/media/work-wedding-invite.webp",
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
    imageSrc: "/media/work-gbp-domination.webp",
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
    imageSrc: "/media/work-qr-menu.webp",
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
