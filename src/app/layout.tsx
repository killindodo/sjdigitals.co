import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans, Unbounded } from "next/font/google";
import Script from "next/script";
import { BRAND_CONFIG } from "@/data/brand";
import { PRODUCT_FAMILIES } from "@/data/services";
import { CookieConsent } from "@/components/legal/CookieConsent";
import "./globals.css";

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-unbounded",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains",
  display: "swap",
});

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || BRAND_CONFIG.domain).replace(/\/+$/, "");

function resolveGaMeasurementId(): string | null {
  const raw = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  if (raw !== undefined && raw.trim() === "") {
    return null;
  }
  const candidate = (raw ?? BRAND_CONFIG.ga4MeasurementId).trim();
  return /^G-[A-Z0-9]+$/i.test(candidate) ? candidate : null;
}

const PROFESSIONAL_SERVICE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": `${SITE_URL}/#professional-service`,
  name: BRAND_CONFIG.brandName,
  legalName: BRAND_CONFIG.legalEntity,
  url: SITE_URL,
  logo: `${SITE_URL}${BRAND_CONFIG.assets.logoFallback}`,
  image: [
    `${SITE_URL}${BRAND_CONFIG.assets.ogImage}`,
    `${SITE_URL}/media/og-image.png`,
  ],
  description:
    "Suryajyoti Digitals is a digital engineering, NFC hardware, brand identity, and local growth studio based in Gaya, Bihar, India.",
  telephone: BRAND_CONFIG.phoneE164,
  email: BRAND_CONFIG.email,
  priceRange: "₹499 - ₹19,999",
  address: {
    "@type": "PostalAddress",
    addressLocality: BRAND_CONFIG.location.city,
    addressRegion: BRAND_CONFIG.location.state,
    addressCountry: "IN",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: BRAND_CONFIG.location.geo.latitude,
    longitude: BRAND_CONFIG.location.geo.longitude,
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ],
      opens: "09:00",
      closes: "21:00",
    },
  ],
  areaServed: [
    { "@type": "City", name: BRAND_CONFIG.location.city },
    { "@type": "State", name: BRAND_CONFIG.location.state },
    { "@type": "Country", name: BRAND_CONFIG.location.country },
  ],
  sameAs: [BRAND_CONFIG.githubUrl],
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: `${BRAND_CONFIG.brandName} Studio Services`,
    itemListElement: PRODUCT_FAMILIES.map((family) => ({
      "@type": "Offer",
      name: family.title,
      description: family.tagline,
      priceCurrency: BRAND_CONFIG.currency.code,
      price: String(family.startingPriceInr),
      availability: "https://schema.org/InStock",
      itemOffered: {
        "@type": "Service",
        name: family.title,
        serviceType: family.tagline,
      },
    })),
  },
} as const;

const SERIALIZED_JSON_LD = JSON.stringify(PROFESSIONAL_SERVICE_JSON_LD).replace(
  /</g,
  "\\u003c"
);

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Suryajyoti Digitals — Web, NFC Cards, Brand & Local Growth Studio",
    template: "%s | Suryajyoti Digitals",
  },
  description:
    "Suryajyoti Digitals in Gaya, Bihar delivers responsive websites, QR digital menus, tap-to-share NFC smart cards, vector brand identity, Google Business Profile SEO, and WhatsApp creatives.",
  alternates: {
    canonical: "/",
  },
  keywords: [
    "Suryajyoti Digitals",
    "Web design Gaya Bihar",
    "NFC smart business cards India",
    "QR code digital menu",
    "Google Business Profile optimization",
    "Logo and visiting card design",
    "Digital wedding invitations WhatsApp",
  ],
  authors: [{ name: BRAND_CONFIG.brandName, url: SITE_URL }],
  creator: BRAND_CONFIG.brandName,
  publisher: BRAND_CONFIG.brandName,
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: BRAND_CONFIG.brandName,
    title: "Suryajyoti Digitals — Web, NFC Cards, Brand & Local Growth Studio",
    description:
      "Fast websites, contactless QR menus, NFC smart cards, CMYK print identity, Google Maps growth, and digital invites from Gaya, Bihar.",
    images: [
      {
        url: "/media/og-image.jpg",
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "Suryajyoti Digitals — Web, NFC Smart Cards & Brand Studio",
      },
      {
        url: "/media/og-image.png",
        width: 1200,
        height: 630,
        type: "image/png",
        alt: "Suryajyoti Digitals — Web, NFC Smart Cards & Brand Studio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Suryajyoti Digitals — Web, NFC Cards, Brand & Local Growth Studio",
    description:
      "Fast websites, contactless QR menus, NFC smart cards, print-ready identity, and Google Maps growth from Gaya, Bihar.",
    images: ["/media/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaMeasurementId = resolveGaMeasurementId();

  return (
    <html
      lang="en"
      className={`${unbounded.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-pearl text-graphite font-sans flex flex-col selection:bg-solar/20 selection:text-graphite">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: SERIALIZED_JSON_LD }}
        />
        {children}
        <CookieConsent />
        {gaMeasurementId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = window.gtag || gtag;
gtag('consent', 'default', {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied'
});
gtag('js', new Date());
gtag('config', '${gaMeasurementId}', {
  anonymize_ip: true,
  allow_google_signals: false,
  allow_ad_personalization_signals: false
});`}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}
