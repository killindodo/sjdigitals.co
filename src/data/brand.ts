export interface GeoCoordinates {
  readonly latitude: number;
  readonly longitude: number;
}

export interface BrandLocation {
  readonly city: string;
  readonly state: string;
  readonly country: string;
  readonly label: string;
  readonly geo: GeoCoordinates;
}

export interface BrandCurrency {
  readonly code: "INR";
  readonly symbol: "₹";
  readonly locale: "en-IN";
}

export interface BrandMediaAssets {
  readonly logoMark: string;
  readonly logoFallback: string;
  readonly fullLogo: string;
  readonly ogImage: string;
}

export interface BrandConfig {
  readonly brandName: string;
  readonly legalEntity: string;
  readonly domain: string;
  readonly ownerName: string;
  readonly phoneDisplay: string;
  readonly phoneE164: string;
  readonly whatsappNumber: string;
  readonly whatsappBaseUrl: string;
  readonly email: string;
  readonly location: BrandLocation;
  readonly businessHours: string;
  readonly githubUrl: string;
  readonly ga4MeasurementId: string;
  readonly currency: BrandCurrency;
  readonly assets: BrandMediaAssets;
}

export interface VisualTokens {
  readonly themeName: string;
  readonly colors: {
    readonly bgPearl: string;
    readonly surfaceGlass: string;
    readonly surfaceGlassBorder: string;
    readonly inkGraphite: string;
    readonly inkSlate: string;
    readonly accentSolar: string;
    readonly prismaticCyan: string;
    readonly prismaticViolet: string;
    readonly prismaticAmber: string;
    readonly prismaticGradient: string;
  };
  readonly typography: {
    readonly display: string;
    readonly sans: string;
    readonly mono: string;
  };
  readonly motion: {
    readonly easeOutExpo: readonly [number, number, number, number];
    readonly easeSmooth: readonly [number, number, number, number];
    readonly transitionMs: number;
  };
  readonly blueprintGrid: {
    readonly viewBoxWidth: number;
    readonly viewBoxHeight: number;
    readonly unit: "px";
  };
}

export const BRAND_CONFIG: BrandConfig = {
  brandName: "Suryajyoti Digitals",
  legalEntity: "Surya Jyoti Enterprises",
  domain: "https://www.suryajyoti.digital",
  ownerName: "Surya Pratap Singh",
  phoneDisplay: "+91 7004185301",
  phoneE164: "+917004185301",
  whatsappNumber: "917004185301",
  whatsappBaseUrl: "https://wa.me/917004185301",
  email: "suryapratapsingh420786@gmail.com",
  location: {
    city: "Gaya",
    state: "Bihar",
    country: "India",
    label: "Gaya, Bihar, India",
    geo: {
      latitude: 24.7955,
      longitude: 85.0002,
    },
  },
  businessHours: "Mon-Sun 09:00 AM - 09:00 PM IST",
  githubUrl: "https://github.com/killindodo",
  ga4MeasurementId: "G-MDH1P42PZZ",
  currency: {
    code: "INR",
    symbol: "₹",
    locale: "en-IN",
  },
  assets: {
    logoMark: "/media/sjlogo.webp",
    logoFallback: "/media/sjlogo.png",
    fullLogo: "/media/fulllogo-with-bg.webp",
    ogImage: "/media/og-image.jpg",
  },
} as const;

export const VISUAL_TOKENS: VisualTokens = {
  themeName: "Pearl x Graphite x Prismatic",
  colors: {
    bgPearl: "#F7F7F5",
    surfaceGlass: "rgba(255, 255, 255, 0.78)",
    surfaceGlassBorder: "rgba(17, 19, 24, 0.08)",
    inkGraphite: "#111318",
    inkSlate: "#5A6270",
    accentSolar: "#D97706",
    prismaticCyan: "#38BDF8",
    prismaticViolet: "#A855F7",
    prismaticAmber: "#F59E0B",
    prismaticGradient: "linear-gradient(135deg, #38BDF8 0%, #A855F7 50%, #F59E0B 100%)",
  },
  typography: {
    display: "Unbounded",
    sans: "Plus Jakarta Sans",
    mono: "JetBrains Mono",
  },
  motion: {
    easeOutExpo: [0.16, 1, 0.3, 1],
    easeSmooth: [0.22, 1, 0.36, 1],
    transitionMs: 220,
  },
  blueprintGrid: {
    viewBoxWidth: 960,
    viewBoxHeight: 560,
    unit: "px",
  },
} as const;
