"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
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

function mergePublicSiteConfig(raw: unknown): PublicSiteConfig {
  if (!raw || typeof raw !== "object") return FALLBACK_PUBLIC_CONFIG;
  const candidate = raw as Partial<PublicSiteConfig>;
  return {
    promoBanner: {
      ...FALLBACK_PUBLIC_CONFIG.promoBanner,
      ...(candidate.promoBanner && typeof candidate.promoBanner === "object"
        ? candidate.promoBanner
        : {}),
    },
    followupPopup: {
      ...FALLBACK_PUBLIC_CONFIG.followupPopup,
      ...(candidate.followupPopup && typeof candidate.followupPopup === "object"
        ? candidate.followupPopup
        : {}),
    },
    starterBundles: {
      ...FALLBACK_PUBLIC_CONFIG.starterBundles,
      ...(candidate.starterBundles && typeof candidate.starterBundles === "object"
        ? candidate.starterBundles
        : {}),
    },
    hiddenPortfolioIds: Array.isArray(candidate.hiddenPortfolioIds)
      ? candidate.hiddenPortfolioIds.filter((id): id is string => typeof id === "string")
      : FALLBACK_PUBLIC_CONFIG.hiddenPortfolioIds,
  };
}

export function StudioSiteProvider({ children }: { readonly children: ReactNode }) {
  const [config, setConfig] = useState<PublicSiteConfig>(FALLBACK_PUBLIC_CONFIG);
  const [totalViews, setTotalViews] = useState<number | null>(null);
  const viewPostStartedRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const loadSiteData = async () => {
      try {
        let alreadyCounted = false;
        try {
          alreadyCounted = window.sessionStorage.getItem("sj_view_counted") === "1";
        } catch {
          alreadyCounted = false;
        }
        const shouldPostView = !alreadyCounted && !viewPostStartedRef.current;
        if (shouldPostView) {
          viewPostStartedRef.current = true;
        }

        const viewsPromise = fetch("/api/views", {
          method: shouldPostView ? "POST" : "GET",
          cache: "no-store",
          signal: controller.signal,
        })
          .then(async (r) => {
            if (!r.ok) {
              if (shouldPostView) viewPostStartedRef.current = false;
              return null;
            }
            const data = await r.json();
            if (shouldPostView && typeof data?.totalViews === "number") {
              try {
                window.sessionStorage.setItem("sj_view_counted", "1");
              } catch {
                // Storage unavailable
              }
            }
            return data;
          })
          .catch(() => {
            if (shouldPostView) viewPostStartedRef.current = false;
            return null;
          });

        const configPromise = fetch("/api/site-config", {
          cache: "no-store",
          signal: controller.signal,
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null);

        const [viewsData, configData] = await Promise.all([
          viewsPromise,
          configPromise,
        ]);

        if (cancelled) return;

        if (typeof viewsData?.totalViews === "number") {
          setTotalViews(viewsData.totalViews);
        } else if (typeof configData?.totalViews === "number") {
          setTotalViews(configData.totalViews);
        }

        if (configData?.config) {
          setConfig(mergePublicSiteConfig(configData.config));
        }
      } catch {
        // Non-blocking fallback cleanly preserves static defaults
      }
    };

    void loadSiteData();
    return () => {
      cancelled = true;
      controller.abort();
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
