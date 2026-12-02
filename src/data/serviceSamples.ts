import type { ProductFamilyId } from "./services.ts";

export interface ServiceSampleItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly badge: string;
  readonly imageSrc: string;
  readonly videoSrc?: string;
  readonly objectFit?: "cover" | "contain";
  readonly surfaceBg?: string;
  readonly liveUrl?: string;
}

export const SERVICE_SAMPLES_BY_FAMILY: Readonly<
  Record<ProductFamilyId, readonly ServiceSampleItem[]>
> = {
  "web-digital-menus": [
    {
      id: "web-sample-misefilms",
      title: "Mise Films Pvt Ltd",
      subtitle: "Cinematic film production studio website with custom sound & reel showcase.",
      badge: "Live Client Site",
      imageSrc: "/media/work-misefilms.webp",
      objectFit: "cover",
      liveUrl: "https://www.misefilms.in",
    },
    {
      id: "web-sample-ics",
      title: "Indian Central School, Gaya",
      subtitle: "Official school portal with admissions, notice boards, and fast mobile navigation.",
      badge: "Live School Portal",
      imageSrc: "/media/work-icsgayaji.webp",
      objectFit: "cover",
      liveUrl: "https://icsgayaji.org",
    },
    {
      id: "web-sample-shivshakti",
      title: "Shivshakti Seva Foundation",
      subtitle: "Bilingual Hindi & English foundation portal built for relief drives and donors.",
      badge: "Live NGO Portal",
      imageSrc: "/media/work-shivshakti.webp",
      objectFit: "cover",
      liveUrl: "https://shivshaktisevafoundation.in",
    },
    {
      id: "web-sample-qr-menu",
      title: "Contactless QR Restaurant Menu",
      subtitle: "Table acrylic QR standee paired with instant zero-app mobile menu browsing.",
      badge: "Canva Studio Preview",
      imageSrc: "/media/work-qr-menu.webp",
      objectFit: "cover",
    },
  ],
  "nfc-smart-cards": [
    {
      id: "nfc-sample-videocard-pro",
      title: "NFC Brass Card + Smartphone Video Intro Hub",
      subtitle: "Canva Pro obsidian & gold tap card opening your live video intro, Save Contact, and WhatsApp hub.",
      badge: "Canva Pro Video Card",
      imageSrc: "/media/canva-pro-videocard-nfc.webp",
      objectFit: "cover",
    },
    {
      id: "nfc-sample-tap",
      title: "One-Tap Bio & Google Review Hub",
      subtitle: "Tap on Android or iPhone to share contact details, links, and direct 5-star reviews.",
      badge: "Canva Pro Preview",
      imageSrc: "/media/sample-nfc-tap.webp",
      objectFit: "cover",
    },
    {
      id: "nfc-sample-profile",
      title: "Suryajyoti Smart Profile Card",
      subtitle: "Custom branded digital vCard & direct action buttons hosted on suryajyoti.digital.",
      badge: "Canva Template",
      imageSrc: "/media/sample-nfc-profile.webp",
      objectFit: "cover",
    },
    {
      id: "nfc-sample-front",
      title: "Dual NFC + Dynamic QR Backup Hardware",
      subtitle: "Precision CR80 smart card finish ensuring 100% compatibility across every smartphone.",
      badge: "Hardware Finish",
      imageSrc: "/textures/nfc-card-front.webp",
      objectFit: "contain",
      surfaceBg: "#111318",
    },
  ],
  "brand-print-identity": [
    {
      id: "brand-sample-misefilms-logo",
      title: "Mise Films Pvt Ltd — Official Brand Emblem",
      subtitle: "Custom scenic film-strip monogram crafted with owner consent for misefilms.in.",
      badge: "Client Logo · Consented",
      imageSrc: "/media/logo-misefilms.webp",
      objectFit: "contain",
      surfaceBg: "#F4EFE6",
      liveUrl: "https://www.misefilms.in",
    },
    {
      id: "brand-sample-shivshakti-logo",
      title: "Shivshakti Seva Foundation — Official Seal",
      subtitle: "Sacred lotus, diya & trishul crest designed with owner consent for bilingual portal & print.",
      badge: "Client Logo · Consented",
      imageSrc: "/media/logo-shivshakti.webp",
      objectFit: "contain",
      surfaceBg: "#FAF6EE",
      liveUrl: "https://shivshaktisevafoundation.in",
    },
    {
      id: "brand-sample-sj-system",
      title: "Suryajyoti Digitals Complete Brand Emblem",
      subtitle: "Full 3D & flat vector lockup engineered for signage, web, and print.",
      badge: "Official Studio Logo",
      imageSrc: "/media/fulllogo-with-bg.webp",
      objectFit: "contain",
      surfaceBg: "#F5EFE6",
    },
    {
      id: "brand-sample-editorial-pro",
      title: "Canva Pro Editorial Stationery & Brand Kit",
      subtitle: "Pantone swatches, cotton letterhead, and metallic brass visiting cards.",
      badge: "Canva Pro Template",
      imageSrc: "/media/canva-pro-brand-kit.webp",
      objectFit: "cover",
    },
  ],
  "local-growth-listings": [
    {
      id: "local-sample-gbp",
      title: "Google Business Profile Top-3 Domination",
      subtitle: "Keyword-tuned Maps profile, local pack ranking signals, and +320% view growth.",
      badge: "Canva Pro Preview",
      imageSrc: "/media/work-gbp-domination.webp",
      objectFit: "cover",
    },
    {
      id: "local-sample-whatsapp",
      title: "WhatsApp Business 1-Click Product Catalog",
      subtitle: "Structured INR product cards with instant cart & direct WhatsApp order checkout.",
      badge: "Canva Pro Preview",
      imageSrc: "/media/sample-whatsapp-catalog.webp",
      objectFit: "cover",
    },
    {
      id: "local-sample-verified-card",
      title: "5.0-Star Verified Maps Reputation Card",
      subtitle: "Consistent NAP citations across JustDial, IndiaMART, Sulekha, TradeIndia, and Bing.",
      badge: "Reputation System",
      imageSrc: "/textures/gbp-card-ui.webp",
      objectFit: "contain",
      surfaceBg: "#EFEFEA",
    },
  ],
  "digital-invites-creatives": [
    {
      id: "invite-sample-video-card",
      title: "Royal Engagement Video Card (MP4 Motion)",
      subtitle: "Canva Pro animated watercolor floral Indian engagement & wedding video invite.",
      badge: "Canva Pro Video Card",
      imageSrc: "/media/canva-pro-wedding-video.webp",
      videoSrc: "/media/canva-pro-wedding-video.mp4",
      objectFit: "cover",
    },
    {
      id: "invite-sample-emerald",
      title: "Royal Emerald & Gold WhatsApp Invite",
      subtitle: "Regal floral border wedding invite formatted for crisp full-screen WhatsApp sharing.",
      badge: "Canva Pro Preview",
      imageSrc: "/media/work-wedding-invite.webp",
      objectFit: "cover",
    },
    {
      id: "invite-sample-portrait",
      title: "Heritage Indian Wedding E-Invite",
      subtitle: "Portrait WhatsApp invitation featuring interactive RSVP & Google Maps venue pin.",
      badge: "Canva Design",
      imageSrc: "/media/sample-royal-invite-portrait.webp",
      objectFit: "contain",
      surfaceBg: "#F7EFE3",
    },
    {
      id: "invite-sample-festive",
      title: "Diwali & Festival Brand Campaign Kit",
      subtitle: "High-converting story, feed post, and offer creative sets for seasonal sales.",
      badge: "Canva Pro Preview",
      imageSrc: "/media/sample-festival-creatives.webp",
      objectFit: "cover",
    },
    {
      id: "invite-sample-ivory",
      title: "Ivory Mandala Shubh Vivah Card",
      subtitle: "Classic ivory and brushed-gold invitation suite delivered within 24-48 hours.",
      badge: "24-48h Express",
      imageSrc: "/textures/invite-card-art.webp",
      objectFit: "contain",
      surfaceBg: "#FAF6EE",
    },
  ],
} as const;
