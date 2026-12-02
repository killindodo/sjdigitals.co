"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface PublicSiteConfig {
  readonly promoBanner: {
    readonly enabled: boolean;
    readonly badge: string;
    readonly text: string;
    readonly ctaLabel: string;
  };
  readonly followupPopup: {
    readonly enabled: boolean;
    readonly delaySeconds: number;
    readonly headline: string;
    readonly subheadline: string;
  };
  readonly starterBundles: {
    readonly enabled: boolean;
  };
  readonly hiddenPortfolioIds: readonly string[];
}

export const FALLBACK_PUBLIC_CONFIG: PublicSiteConfig = {
  promoBanner: {
    enabled: true,
    badge: "STUDIO LAUNCH OFFER",
    text: "Book 2+ services (Website + Maps + NFC Card) for 5%-10% bundle savings and 24-48h sample previews.",
    ctaLabel: "Build Bundle",
  },
  followupPopup: {
    enabled: true,
    delaySeconds: 10,
    headline: "Get Free Samples & Pricing on Your Phone",
    subheadline:
      "Leave your name & WhatsApp number. Our Gaya studio team will send relevant work samples and a quick estimate.",
  },
  starterBundles: {
    enabled: true,
  },
  hiddenPortfolioIds: [],
};

interface StudioSiteState {
  readonly config: PublicSiteConfig;
  readonly totalViews: number | null;
}

const StudioSiteContext = createContext<StudioSiteState>({
  config: FALLBACK_PUBLIC_CONFIG,
  totalViews: null,
});

export function StudioSiteProvider({ children }: { readonly children: ReactNode }) {
  const [config, setConfig] = useState<PublicSiteConfig>(FALLBACK_PUBLIC_CONFIG);
  const [totalViews, setTotalViews] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadSiteData = async () => {
      try {
        const alreadyCounted = window.sessionStorage.getItem("sj_view_counted") === "1";
        const viewsPromise = fetch("/api/views", {
          method: alreadyCounted ? "GET" : "POST",
          cache: "no-store",
        }).then((r) => (r.ok ? r.json() : null));

        const configPromise = fetch("/api/site-config", {
          cache: "no-store",
        }).then((r) => (r.ok ? r.json() : null));

        const [viewsData, configData] = await Promise.all([
          viewsPromise,
          configPromise,
        ]);

        if (cancelled) return;

        if (typeof viewsData?.totalViews === "number") {
          setTotalViews(viewsData.totalViews);
          window.sessionStorage.setItem("sj_view_counted", "1");
        } else if (typeof configData?.totalViews === "number") {
          setTotalViews(configData.totalViews);
        }

        if (configData?.config) {
          setConfig(configData.config as PublicSiteConfig);
        }
      } catch {
        // Non-blocking fallback cleanly preserves static defaults
      }
    };

    void loadSiteData();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(
    () => ({ config, totalViews }),
    [config, totalViews],
  );

  return (
    <StudioSiteContext.Provider value={value}>
      {children}
    </StudioSiteContext.Provider>
  );
}

export function useStudioSite(): StudioSiteState {
  return useContext(StudioSiteContext);
}
