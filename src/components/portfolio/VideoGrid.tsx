"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  Film,
  Globe,
  Layers,
  LayoutGrid,
  Lock,
  MailOpen,
  MapPin,
  MessageCircle,
  Nfc,
  Pause,
  PenTool,
  Play,
  QrCode,
  Star,
  TrendingUp,
} from "lucide-react";
import {
  featuredItems,
  videoItems,
  type PortfolioItem,
  type PortfolioShowcaseItem,
  type PortfolioVideoItem,
} from "@/data/portfolio";
import { PRODUCT_FAMILY_BY_ID, type ProductFamilyId } from "@/data/services";
import { trackStudioEvent } from "@/lib/analytics";
import { buildWhatsAppInquiryUrl, formatInr } from "@/lib/quotation";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";
import { useStudioSite } from "@/components/studio/StudioSiteContext";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
const PortfolioViewFallback = () => (
  <div
    aria-hidden="true"
    className="h-[460px] w-full rounded-[28px] border border-white/70 bg-white/35 animate-pulse"
  />
);

const RotaryPortfolioDeck = dynamic(
  () =>
    import("@/components/portfolio/RotaryPortfolioDeck").then(
      (m) => m.RotaryPortfolioDeck,
    ),
  { ssr: false, loading: PortfolioViewFallback },
);
const SpatialReelStage = dynamic(
  () =>
    import("@/components/portfolio/SpatialReelStage").then(
      (m) => m.SpatialReelStage,
    ),
  { ssr: false, loading: PortfolioViewFallback },
);
const SpatialVaultWall = dynamic(
  () =>
    import("@/components/portfolio/SpatialVaultWall").then(
      (m) => m.SpatialVaultWall,
    ),
  { ssr: false, loading: PortfolioViewFallback },
);
const SpatialExhibition = dynamic(
  () =>
    import("@/components/portfolio/SpatialExhibition").then(
      (m) => m.SpatialExhibition,
    ),
  { ssr: false, loading: PortfolioViewFallback },
);
const SpatialConstellation = dynamic(
  () =>
    import("@/components/portfolio/SpatialConstellation").then(
      (m) => m.SpatialConstellation,
    ),
  { ssr: false, loading: PortfolioViewFallback },
);
const SpatialDepthDrum = dynamic(
  () =>
    import("@/components/portfolio/SpatialDepthDrum").then(
      (m) => m.SpatialDepthDrum,
    ),
  { ssr: false, loading: PortfolioViewFallback },
);

export type PortfolioFilterKey =
  | "all"
  | "web-menus"
  | "brand-3d"
  | "nfc-invites"
  | "local-growth";

export interface VideoGridProps {
  /** Optional callback to pre-select the corresponding studio station in StudioFloorMap. */
  readonly onSelectStation?: (familyId: ProductFamilyId) => void;
}

interface FilterOption {
  readonly key: PortfolioFilterKey;
  readonly label: string;
  readonly matches: (familyId: ProductFamilyId) => boolean;
}

const SELECTED_DRUM_IDS: readonly string[] = [
  "indian-central-school-portal",
  "mise-films-studio",
  "shivshakti-seva-foundation",
  "suryajyoti-3d-motion-logo",
  "smart-nfc-visiting-card",
  "royal-engagement-video-card",
] as const;

const PORTFOLIO_FILTERS: readonly FilterOption[] = [
  {
    key: "all",
    label: "Selected",
    matches: () => true,
  },
  {
    key: "web-menus",
    label: "Websites & Menus",
    matches: (familyId) => familyId === "web-digital-menus",
  },
  {
    key: "brand-3d",
    label: "Logos & 3D",
    matches: (familyId) => familyId === "brand-print-identity",
  },
  {
    key: "nfc-invites",
    label: "Smart Cards & Invites",
    matches: (familyId) =>
      familyId === "nfc-smart-cards" || familyId === "digital-invites-creatives",
  },
  {
    key: "local-growth",
    label: "Local Growth",
    matches: (familyId) => familyId === "local-growth-listings",
  },
] as const;

function renderFilterIcon(key: PortfolioFilterKey, isActive: boolean) {
  const iconClass = `h-4 w-4 shrink-0 ${isActive ? "text-solar" : "text-slate-text"}`;
  switch (key) {
    case "all":
      return <LayoutGrid className={iconClass} aria-hidden="true" />;
    case "web-menus":
      return <Globe className={iconClass} aria-hidden="true" />;
    case "brand-3d":
      return <PenTool className={iconClass} aria-hidden="true" />;
    case "nfc-invites":
      return <Nfc className={iconClass} aria-hidden="true" />;
    case "local-growth":
      return <MapPin className={iconClass} aria-hidden="true" />;
  }
}

function formatHostname(liveUrl?: string): string {
  if (!liveUrl) return "suryajyoti.digital";
  try {
    const parsed = new URL(liveUrl);
    const hostname = parsed.hostname.replace(/^www\./, "");
    const trimmedPath = parsed.pathname.replace(/\/+$/, "");
    return trimmedPath && trimmedPath !== "/" ? `${hostname}${trimmedPath}` : hostname;
  } catch {
    return liveUrl;
  }
}

function getBalancedGridClassName(
  count: number,
  options: { readonly singleMaxWidth?: boolean } = {},
): string {
  if (count === 1) {
    return options.singleMaxWidth
      ? "grid grid-cols-1 gap-5 max-w-2xl"
      : "grid grid-cols-1 gap-5";
  }
  if (count === 2 || count === 4) {
    return "grid grid-cols-1 gap-5 md:grid-cols-2";
  }
  return "grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3";
}

function trackPortfolioView(item: PortfolioItem) {
  trackStudioEvent("portfolio_item_view", {
    portfolio_id: item.id,
    service_category: item.familyId,
  });
}

interface PortfolioVideoCardProps {
  readonly item: PortfolioVideoItem;
  readonly reducedMotion: boolean;
  readonly onScopeStation: (item: PortfolioItem) => void;
}

function PortfolioVideoCard({
  item,
  reducedMotion,
  onScopeStation,
}: PortfolioVideoCardProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isIntersecting, setIsIntersecting] = useState(false);
  const [docHidden, setDocHidden] = useState(false);
  const [playIntent, setPlayIntent] = useState<"auto" | "playing" | "paused">("auto");
  const [isPlaying, setIsPlaying] = useState(false);

  const station = PRODUCT_FAMILY_BY_ID[item.familyId];

  useEffect(() => {
    const handleVisibility = () => setDocHidden(document.hidden);
    handleVisibility();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  useEffect(() => {
    const target = frameRef.current;
    const videoEl = videoRef.current;
    if (!target) {
      return;
    }
    if (typeof IntersectionObserver === "undefined") {
      Promise.resolve().then(() => setIsIntersecting(true));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const inView = Boolean(entry?.isIntersecting);
        setIsIntersecting(inView);
        if (!inView && reducedMotion) {
          setPlayIntent((prev) => (prev === "playing" ? "auto" : prev));
        }
      },
      { threshold: 0.35 },
    );

    observer.observe(target);
    return () => {
      observer.disconnect();
      videoEl?.pause();
    };
  }, [reducedMotion]);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    const shouldPlay =
      isIntersecting &&
      !docHidden &&
      (playIntent === "playing" || (playIntent === "auto" && !reducedMotion));

    if (shouldPlay) {
      videoEl.muted = true;
      const playPromise = videoEl.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          setIsPlaying(false);
        });
      }
    } else {
      videoEl.pause();
    }
  }, [docHidden, isIntersecting, playIntent, reducedMotion]);

  const handleTogglePlay = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    if (!videoEl.paused) {
      setPlayIntent("paused");
      videoEl.pause();
      return;
    }

    setPlayIntent("playing");
    videoEl.muted = true;
    const playPromise = videoEl.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        setIsPlaying(false);
      });
    }
    trackPortfolioView(item);
  };

  const statusLabel = isPlaying
    ? "Playing"
    : reducedMotion && playIntent === "auto"
      ? "Paused (Reduced Motion)"
      : "Paused";

  return (
    <article className="glass-surface prismatic-border-hover rounded-2xl overflow-hidden shadow-xs flex flex-col justify-between transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md">
      <div>
        <div
          ref={frameRef}
          className="relative aspect-video w-full overflow-hidden bg-[#ECE6DA] border-b border-graphite/[0.08]"
        >
          <video
            ref={videoRef}
            muted
            playsInline
            loop
            preload="metadata"
            poster={item.poster}
            aria-label={`${item.title} motion showcase`}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            className="h-full w-full object-cover"
          >
            <source src={item.videoSrc} type="video/mp4" />
            {item.fallbackVideoSrc ? (
              <source src={item.fallbackVideoSrc} type="video/mp4" />
            ) : null}
          </video>

          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-graphite/15 bg-pearl/92 backdrop-blur-md px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-graphite shadow-2xs">
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  isPlaying ? "bg-solar" : "bg-graphite/35"
                }`}
                aria-hidden="true"
              />
              <span>{statusLabel}</span>
            </span>

            <span className="inline-flex items-center gap-1 rounded-full border border-graphite/15 bg-pearl/92 backdrop-blur-md px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-text shadow-2xs">
              <Film className="h-3 w-3 text-solar" aria-hidden="true" />
              <span>
                {item.familyId === "digital-invites-creatives"
                  ? "Canva Pro Video Card"
                  : "3D Logo Reel"}
              </span>
            </span>
          </div>

          <button
            type="button"
            onClick={handleTogglePlay}
            aria-pressed={isPlaying}
            aria-label={isPlaying ? `Pause ${item.title}` : `Play ${item.title}`}
            className="absolute bottom-3 right-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-graphite/90 px-3.5 py-2 font-mono text-xs uppercase tracking-[0.12em] text-pearl shadow-md backdrop-blur-md transition-colors hover:bg-graphite cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4 text-solar shrink-0" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 text-solar shrink-0" aria-hidden="true" />
                <span>Play</span>
              </>
            )}
          </button>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-text">
              {item.category}
            </span>
            <span className="rounded-md border border-solar/25 bg-solar/10 px-2 py-0.5 font-mono text-[11px] text-amber-800">
              {item.familyId === "digital-invites-creatives"
                ? "Video Card"
                : "3D Animation"}
            </span>
          </div>

          <h3 className="font-sans text-xl font-semibold tracking-tight text-graphite">
            {item.title}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-text">{item.summary}</p>

          <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={`${item.title} highlights`}>
            {item.highlights.map((highlight) => (
              <li
                key={highlight}
                className="inline-flex items-center gap-1 rounded-lg border border-graphite/10 bg-white/80 px-2.5 py-1 font-mono text-[11px] text-graphite"
              >
                <Check className="h-3 w-3 text-solar shrink-0" aria-hidden="true" />
                <span>{highlight}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-graphite/[0.08] px-5 py-4 sm:px-6">
        <span className="font-mono text-xs text-slate-text">
          {`${station.title} · From ${formatInr(station.startingPriceInr)}`}
        </span>

        <button
          type="button"
          onClick={() => onScopeStation(item)}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-graphite px-4 py-2 text-xs sm:text-sm font-medium text-pearl shadow-xs transition-colors hover:bg-graphite/90 prismatic-border-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
        >
          <span>Get a Brand Quote</span>
          <ArrowRight className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

function WebScreenshotBrowserFrame({
  item,
  imageSrc,
  flatChrome = false,
}: {
  readonly item: PortfolioShowcaseItem;
  readonly imageSrc: string;
  readonly flatChrome?: boolean;
}) {
  const displayHost = formatHostname(item.liveUrl);

  return (
    <div
      className={`relative overflow-hidden border-b px-3.5 pt-3.5 ${
        flatChrome
          ? "border-graphite/[0.08] bg-[#F4F3EE]"
          : "border-white/40 bg-white/20 backdrop-blur-xl"
      }`}
    >
      <div
        className={`overflow-hidden rounded-t-xl border border-b-0 shadow-xs transition-transform duration-300 ease-out group-hover:-translate-y-0.5 ${
          flatChrome
            ? "border-graphite/12 bg-white/95"
            : "border-white/55 bg-white/45 backdrop-blur-lg"
        }`}
      >
        <div
          className={`flex items-center justify-between gap-2 border-b px-3 py-2 ${
            flatChrome
              ? "border-graphite/[0.08] bg-white/95"
              : "border-white/40 bg-white/40"
          }`}
        >
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-graphite/25" />
            <span className="h-2 w-2 rounded-full bg-graphite/20" />
            <span className="h-2 w-2 rounded-full bg-graphite/15" />
          </div>

          <div className="flex min-w-0 flex-1 justify-center">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/60 bg-white/55 px-2.5 py-0.5 font-mono text-[10px] text-graphite shadow-2xs">
              <Lock className="h-2.5 w-2.5 shrink-0 text-solar" aria-hidden="true" />
              <span className="truncate">{displayHost}</span>
            </span>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-600/20 bg-emerald-500/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-emerald-900">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
            <span>Live</span>
          </span>
        </div>

        <div className="relative aspect-[16/10] w-full overflow-hidden bg-graphite/10">
          <Image
            src={imageSrc}
            alt={`${item.title} live website preview on ${displayHost}`}
            width={1280}
            height={800}
            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="h-full w-full object-cover object-top transition-[transform,object-position] duration-[1800ms] ease-out group-hover:scale-[1.03] group-hover:object-[50%_28%]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-graphite/10 via-transparent to-white/25 opacity-75 transition-opacity duration-500 group-hover:opacity-100"
          />
          {item.liveUrl ? (
            <span
              className={`pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full border border-white/25 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-pearl opacity-0 transition-all duration-300 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 ${
                flatChrome ? "bg-[#10131C]/90" : "bg-[#10131C]/70 backdrop-blur-xl"
              }`}
            >
              <span>Live Site</span>
              <ArrowUpRight className="h-3 w-3 text-solar" aria-hidden="true" />
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function WebDeploymentSchematic({ item }: { readonly item: PortfolioShowcaseItem }) {
  const displayHost = formatHostname(item.liveUrl);

  return (
    <div className="relative overflow-hidden border-b border-graphite/[0.08] bg-gradient-to-b from-[#F4F3EE] to-[#EAE8E0] px-3.5 pt-3.5">
      <div className="overflow-hidden rounded-t-xl border border-b-0 border-graphite/12 bg-white shadow-xs transition-transform duration-300 ease-out group-hover:-translate-y-0.5">
        <div className="flex items-center justify-between gap-2 border-b border-graphite/[0.08] bg-[#FAF9F6] px-3 py-2">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-graphite/20" />
            <span className="h-2 w-2 rounded-full bg-graphite/15" />
            <span className="h-2 w-2 rounded-full bg-graphite/10" />
          </div>

          <div className="flex min-w-0 flex-1 justify-center">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-graphite/10 bg-white px-2.5 py-0.5 font-mono text-[10px] text-graphite shadow-2xs">
              <Lock className="h-2.5 w-2.5 shrink-0 text-solar" aria-hidden="true" />
              <span className="truncate">{displayHost}</span>
            </span>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-600/20 bg-emerald-500/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-emerald-800">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
            <span>Live</span>
          </span>
        </div>

        <div
          className="relative flex aspect-[16/10] w-full flex-col justify-between bg-white p-4"
          aria-hidden="true"
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                "radial-gradient(rgba(17, 19, 24, 0.1) 1px, transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          />
          <div className="relative flex items-center justify-between gap-3">
            <div className="space-y-2 flex-1">
              <div className="h-2 w-20 rounded-full bg-solar/60" />
              <div className="h-3.5 w-4/5 rounded-md bg-graphite/85" />
              <div className="h-2.5 w-3/5 rounded-md bg-graphite/20" />
            </div>
            <div className="h-12 w-14 shrink-0 rounded-lg border border-graphite/12 bg-pearl flex items-center justify-center">
              <Globe className="h-5 w-5 text-solar" />
            </div>
          </div>

          <div className="relative grid grid-cols-3 gap-2.5 pt-3">
            <div className="h-10 rounded-lg border border-graphite/10 bg-pearl/85" />
            <div className="h-10 rounded-lg border border-graphite/10 bg-pearl/85" />
            <div className="h-10 rounded-lg border border-solar/25 bg-solar/10" />
          </div>
        </div>
      </div>
    </div>
  );
}

function ShowcaseImagePreview({
  item,
  imageSrc,
}: {
  readonly item: PortfolioShowcaseItem;
  readonly imageSrc: string;
}) {
  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/40 bg-graphite/10">
      <Image
        src={imageSrc}
        alt={`${item.title} — ${item.category} by Suryajyoti Digitals`}
        width={1600}
        height={900}
        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
        className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}

function ShowcaseArchitecturalPreview({ item }: { readonly item: PortfolioShowcaseItem }) {
  if (item.id === "smart-nfc-visiting-card") {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-graphite/[0.08] bg-gradient-to-br from-[#F7F7F5] to-[#EAE8E1] p-4 flex items-center justify-center">
        <div
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(17,19,24,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,19,24,0.06) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
          aria-hidden="true"
        />
        <div className="relative flex h-32 w-56 flex-col justify-between rounded-xl border border-white/15 bg-graphite p-4 text-pearl shadow-lg transition-transform duration-300 ease-out group-hover:-translate-y-0.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-pearl/75">
              TAP-TO-SHARE CARD
            </span>
            <Nfc className="h-4 w-4 text-solar" aria-hidden="true" />
          </div>
          <div className="flex items-end justify-between">
            <div>
              <div className="h-1.5 w-20 rounded-full bg-pearl/85 mb-1.5" />
              <div className="h-1 w-12 rounded-full bg-pearl/35" />
            </div>
            <svg
              width="36"
              height="24"
              viewBox="0 0 36 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M12 18C15.5 14.5 20.5 14.5 24 18"
                stroke="#D97706"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M8 14C13.5 8.5 22.5 8.5 28 14"
                stroke="#F59E0B"
                strokeOpacity="0.7"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M4 10C11.8 2.5 24.2 2.5 32 10"
                stroke="#F7F7F5"
                strokeOpacity="0.35"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      </div>
    );
  }

  if (item.id === "royal-whatsapp-wedding-invite") {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-graphite/[0.08] bg-gradient-to-br from-[#FAF6EE] to-[#EFE6D4] p-4 flex items-center justify-center">
        <div className="relative flex h-36 w-60 flex-col items-center justify-between rounded-xl border border-solar/35 bg-white/92 px-4 py-3.5 shadow-sm transition-transform duration-300 ease-out group-hover:-translate-y-0.5">
          <div
            className="pointer-events-none absolute inset-1.5 rounded-lg border border-solar/20"
            aria-hidden="true"
          />
          <div className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-amber-800">
            <MailOpen className="h-3 w-3 text-solar" aria-hidden="true" />
            <span>WHATSAPP DIGITAL INVITE</span>
          </div>

          <div className="flex flex-col items-center gap-1.5" aria-hidden="true">
            <div className="h-2.5 w-32 rounded-full bg-graphite/80" />
            <div className="h-1.5 w-22 rounded-full bg-solar/50" />
          </div>

          <div className="flex items-center gap-2 font-mono text-[9px] text-graphite">
            <span className="inline-flex items-center gap-1 rounded-md border border-graphite/10 bg-pearl px-2 py-0.5">
              <Calendar className="h-2.5 w-2.5 text-solar" aria-hidden="true" />
              <span>RSVP</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-graphite/10 bg-pearl px-2 py-0.5">
              <MapPin className="h-2.5 w-2.5 text-solar" aria-hidden="true" />
              <span>VENUE MAP</span>
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (item.id === "google-business-profile-domination") {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-graphite/[0.08] bg-gradient-to-br from-[#F7F7F5] to-[#E8ECEF] p-4 flex items-center justify-center">
        <div className="relative flex h-36 w-full max-w-[300px] flex-col justify-between rounded-xl border border-graphite/12 bg-white/94 p-4 shadow-sm transition-transform duration-300 ease-out group-hover:-translate-y-0.5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-graphite">
              <MapPin className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
              <span>GOOGLE MAPS TOP 3</span>
            </div>
            <div className="flex items-center gap-0.5" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((index) => (
                <Star key={index} className="h-3 w-3 fill-solar text-solar" />
              ))}
            </div>
          </div>

          <div className="space-y-2" aria-hidden="true">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-semibold text-amber-800">#01</span>
              <div className="h-2 flex-1 rounded-full bg-solar/80" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-slate-text">#02</span>
              <div className="h-2 w-3/4 rounded-full bg-graphite/20" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-slate-text">#03</span>
              <div className="h-2 w-1/2 rounded-full bg-graphite/12" />
            </div>
          </div>

          <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.12em] text-slate-text">
            <span>VERIFIED LISTINGS &amp; REVIEWS</span>
            <TrendingUp className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-graphite/[0.08] bg-gradient-to-br from-[#F7F7F5] to-[#ECEAE3] p-4 flex items-center justify-center">
      <div className="relative flex h-36 w-full max-w-[300px] items-center gap-4 rounded-xl border border-graphite/12 bg-white/94 p-4 shadow-sm transition-transform duration-300 ease-out group-hover:-translate-y-0.5">
        <div className="flex h-22 w-22 shrink-0 flex-col items-center justify-center rounded-lg border border-graphite/15 bg-pearl">
          <QrCode className="h-11 w-11 text-graphite" aria-hidden="true" />
          <span className="mt-1 font-mono text-[8px] uppercase tracking-[0.14em] text-amber-800">
            SCAN MENU
          </span>
        </div>

        <div className="flex flex-1 flex-col justify-between h-22 py-0.5" aria-hidden="true">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-slate-text">
              TABLE QR STANDEE
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-solar" />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="h-1.5 w-16 rounded-full bg-graphite/80" />
              <div className="h-1.5 w-6 rounded-full bg-solar/70" />
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="h-1.5 w-20 rounded-full bg-graphite/35" />
              <div className="h-1.5 w-6 rounded-full bg-graphite/20" />
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="h-1.5 w-14 rounded-full bg-graphite/35" />
              <div className="h-1.5 w-6 rounded-full bg-graphite/20" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface FeaturedPortfolioCardProps {
  readonly item: PortfolioShowcaseItem;
  readonly isWideBanner?: boolean;
  readonly isCompactFlank?: boolean;
  readonly inRotaryStage?: boolean;
  readonly onScopeStation: (item: PortfolioItem) => void;
}

function FeaturedPortfolioCard({
  item,
  isWideBanner = false,
  isCompactFlank = false,
  inRotaryStage = false,
  onScopeStation,
}: FeaturedPortfolioCardProps) {
  const [imgSrc, setImgSrc] = useState(
    item.imageSrc ?? "/media/fulllogo-with-bg.webp",
  );
  const station = PRODUCT_FAMILY_BY_ID[item.familyId];

  const inquiryHref = buildWhatsAppInquiryUrl(
    { stationIds: [item.familyId] },
    { note: `Portfolio reference: ${item.title}` },
  );

  const shellClassName = inRotaryStage
    ? "group flex flex-col justify-between bg-transparent"
    : "glass-surface prismatic-border-hover group rounded-2xl overflow-hidden shadow-xs flex flex-col justify-between transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md";

  return (
    <article className={shellClassName}>
      <div>
        {item.mediaType === "image" ? (
          <div
            className={`relative w-full overflow-hidden border-b border-graphite/[0.08] bg-[#F5EFE6] ${
              isWideBanner
                ? "aspect-[16/8] sm:aspect-[21/9] max-h-[340px]"
                : "aspect-[16/10] px-3"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imgSrc}
              onError={() => {
                if (item.fallbackImageSrc && imgSrc !== item.fallbackImageSrc) {
                  setImgSrc(item.fallbackImageSrc);
                }
              }}
              alt={`${item.title} — ${item.category} by Suryajyoti Digitals`}
              width={1600}
              height={666}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-contain object-center transition-transform duration-500 ease-out group-hover:scale-[1.02]"
            />
            <span className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-graphite/15 bg-pearl/92 backdrop-blur-md px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-graphite shadow-2xs">
              <PenTool className="h-3 w-3 text-solar" aria-hidden="true" />
              <span>Print &amp; Vector Brand Kit</span>
            </span>
          </div>
        ) : item.mediaType === "web" && item.imageSrc ? (
          <WebScreenshotBrowserFrame
            item={item}
            imageSrc={item.imageSrc}
            flatChrome={inRotaryStage}
          />
        ) : item.mediaType === "web" ? (
          <WebDeploymentSchematic item={item} />
        ) : item.imageSrc ? (
          <ShowcaseImagePreview item={item} imageSrc={item.imageSrc} />
        ) : (
          <ShowcaseArchitecturalPreview item={item} />
        )}

        <div className={isCompactFlank ? "p-4 sm:p-5" : "p-5 sm:p-6"}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-text">
              {item.category}
            </span>
            <span className="rounded-md border border-graphite/12 bg-graphite/[0.05] px-2 py-0.5 font-mono text-[11px] text-graphite">
              {item.mediaType === "web" && item.liveUrl ? "Live Site" : station.title}
            </span>
          </div>

          <h3 className="font-sans text-lg sm:text-xl font-semibold tracking-tight text-graphite">
            {item.title}
          </h3>
          <p
            className={
              isCompactFlank
                ? "mt-1.5 text-xs leading-relaxed text-slate-text line-clamp-2"
                : "mt-2 text-sm leading-relaxed text-slate-text"
            }
          >
            {item.summary}
          </p>

          {!isCompactFlank ? (
            <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={`${item.title} highlights`}>
              {item.highlights.map((highlight) => (
                <li
                  key={highlight}
                  className={`inline-flex items-center gap-1 rounded-lg border border-graphite/12 px-2.5 py-1 font-mono text-[11px] text-graphite ${
                    inRotaryStage ? "bg-white/95" : "bg-white/65 backdrop-blur-md"
                  }`}
                >
                  <Check className="h-3 w-3 text-solar shrink-0" aria-hidden="true" />
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      {!isCompactFlank ? (
        <div
          className={`flex flex-wrap items-center justify-between gap-2.5 border-t border-graphite/10 px-5 py-4 sm:px-6 ${
            inRotaryStage ? "bg-white/95" : "bg-white/35 backdrop-blur-md"
          }`}
        >
        {item.mediaType === "web" && item.liveUrl ? (
          <>
            <a
              href={item.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackPortfolioView(item)}
              data-cursor-label="OPEN"
              className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-1.5 bg-graphite px-5 py-2 text-xs sm:text-sm font-medium text-pearl shadow-xs hover:bg-graphite/95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              <span>Visit Live Site</span>
              <ArrowUpRight className="h-4 w-4 text-solar" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => onScopeStation(item)}
              data-cursor-label="PRICE"
              className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-1.5 border border-white/65 bg-white/55 backdrop-blur-md px-4 py-2 text-xs sm:text-sm font-medium text-graphite hover:bg-white/80 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              <span>Get Similar Site</span>
              <ArrowRight className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onScopeStation(item)}
              data-cursor-label="PRICE"
              className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-1.5 bg-graphite px-5 py-2 text-xs sm:text-sm font-medium text-pearl shadow-xs hover:bg-graphite/95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              <span>Customize &amp; Price</span>
              <ArrowRight className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
            </button>

            <a
              href={inquiryHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackPortfolioView(item)}
              className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-1.5 border border-white/65 bg-white/55 backdrop-blur-md px-4 py-2 text-xs sm:text-sm font-medium text-graphite hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              <MessageCircle className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
              <span>Ask on WhatsApp</span>
            </a>
          </>
        )}
        </div>
      ) : null}
    </article>
  );
}

export function VideoGrid({ onSelectStation }: VideoGridProps = {}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const {
    isGpuPaused,
    reducedMotion,
    setGpuPaused,
    scrollToTarget,
    requestServicePreselect,
  } = useStudioRuntime();
  const { config } = useStudioSite();
  const hiddenIds = useMemo(
    () => new Set(config.hiddenPortfolioIds),
    [config.hiddenPortfolioIds],
  );
  const [activeFilter, setActiveFilter] = useState<PortfolioFilterKey>("all");
  const [showAllInDrum, setShowAllInDrum] = useState(false);
  const [showcaseMode, setShowcaseMode] = useState<
    "drum" | "constellation" | "exhibition" | "rotary" | "vault" | "grid"
  >("drum");

  // Keep ScrollTrigger pin offsets fresh when filters, modes, or /admin hidden IDs change
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    let timerId = 0;
    const rafId = window.requestAnimationFrame(() => {
      timerId = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 60);
    });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [activeFilter, showcaseMode, hiddenIds, showAllInDrum]);

  useEffect(() => {
    const target = sectionRef.current;
    if (!target || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setGpuPaused("video-grid", Boolean(entry?.isIntersecting));
      },
      { threshold: 0.08 },
    );

    observer.observe(target);
    return () => {
      observer.disconnect();
      setGpuPaused("video-grid", false);
    };
  }, [setGpuPaused]);

  const activeFilterOption = useMemo(
    () =>
      PORTFOLIO_FILTERS.find((option) => option.key === activeFilter) ??
      PORTFOLIO_FILTERS[0],
    [activeFilter],
  );

  const filteredVideos = useMemo(
    () =>
      videoItems.filter(
        (item) =>
          !hiddenIds.has(item.id) && activeFilterOption.matches(item.familyId),
      ),
    [activeFilterOption, hiddenIds],
  );

  const filteredFeatured = useMemo(
    () =>
      featuredItems.filter(
        (item) =>
          !hiddenIds.has(item.id) && activeFilterOption.matches(item.familyId),
      ),
    [activeFilterOption, hiddenIds],
  );

  const filteredLiveWebsites = useMemo(
    () =>
      filteredFeatured.filter(
        (item) => item.mediaType === "web" && Boolean(item.imageSrc),
      ),
    [filteredFeatured],
  );

  const filteredOtherShowcase = useMemo(
    () =>
      filteredFeatured.filter(
        (item) => !(item.mediaType === "web" && Boolean(item.imageSrc)),
      ),
    [filteredFeatured],
  );

  const filterCounts = useMemo(() => {
    const visibleVideos = videoItems.filter((item) => !hiddenIds.has(item.id));
    const visibleFeatured = featuredItems.filter((item) => !hiddenIds.has(item.id));
    const counts: Record<PortfolioFilterKey, number> = {
      all: visibleVideos.length + visibleFeatured.length,
      "web-menus": 0,
      "brand-3d": 0,
      "nfc-invites": 0,
      "local-growth": 0,
    };

    for (const option of PORTFOLIO_FILTERS) {
      if (option.key === "all") continue;
      counts[option.key] =
        visibleVideos.filter((item) => option.matches(item.familyId)).length +
        visibleFeatured.filter((item) => option.matches(item.familyId)).length;
    }
    return counts;
  }, [hiddenIds]);

  const handleScopeStation = (item: PortfolioItem) => {
    trackPortfolioView(item);
    onSelectStation?.(item.familyId);
    requestServicePreselect(item.familyId);
    scrollToTarget("#studio-map");
  };

  const rotaryShowcaseItems = useMemo(
    () => [...filteredLiveWebsites, ...filteredOtherShowcase],
    [filteredLiveWebsites, filteredOtherShowcase],
  );

  const allFilteredItems = useMemo(
    () => [...filteredLiveWebsites, ...filteredVideos, ...filteredOtherShowcase],
    [filteredLiveWebsites, filteredVideos, filteredOtherShowcase],
  );

  // Keep the default 3D Depth Drum lightweight & smooth (6 curated flagship samples).
  // Users can still browse all 13 works via "View All", category filters, or Grid view.
  const curatedDrumItems = useMemo(() => {
    if (activeFilter !== "all" || showAllInDrum) return allFilteredItems;
    const picked = SELECTED_DRUM_IDS.map((id) =>
      allFilteredItems.find((item) => item.id === id),
    ).filter((item): item is PortfolioItem => Boolean(item));
    return picked.length > 0 ? picked : allFilteredItems.slice(0, 6);
  }, [activeFilter, showAllInDrum, allFilteredItems]);

  const totalVisibleCount = allFilteredItems.length;

  const liveWebGridClassName = getBalancedGridClassName(filteredLiveWebsites.length);
  const isSingleImageBanner =
    filteredOtherShowcase.length === 1 &&
    filteredOtherShowcase[0]?.mediaType === "image";
  const otherShowcaseGridClassName = getBalancedGridClassName(
    filteredOtherShowcase.length,
    { singleMaxWidth: !isSingleImageBanner },
  );

  return (
    <section
      id="selected-work"
      ref={sectionRef}
      className="relative z-20 scroll-mt-20 border-t border-graphite/10 py-16 md:py-24 pointer-events-auto"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        {/* Section header (clean, calm — zero redundant telemetry pill) */}
        <ScrollReveal className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between mb-6 md:mb-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-slate-text mb-2">
              <Layers className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
              <span>Selected Work</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-graphite">
              Live Client Websites, Brand Systems &amp; Smart Cards.
            </h2>
            <p className="mt-2 text-sm sm:text-base leading-relaxed text-slate-text">
              Shipped websites, 3D logo reveals, and print-ready identity work from Gaya.
            </p>
          </div>
          <div className="hidden" aria-hidden="true" data-gpu-paused={isGpuPaused ? "true" : "false"} />
        </ScrollReveal>

        {/* Single calm toolbar: Category Filters + Compact View Mode Switcher */}
        <div className="mb-6 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div
            role="group"
            aria-label="Filter portfolio work by category"
            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto sm:flex-wrap xl:flex-nowrap"
          >
            {PORTFOLIO_FILTERS.map((filter) => {
              const isActive = activeFilter === filter.key;
              return (
                <button
                  key={filter.key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveFilter(filter.key)}
                  className={`soft-pill-btn prismatic-border-hover shrink-0 inline-flex min-h-[38px] items-center gap-1.5 border px-3 py-1.5 text-xs font-medium cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                    isActive
                      ? "border-graphite bg-graphite text-pearl shadow-sm"
                      : "glass-surface text-graphite hover:bg-white/75"
                  }`}
                >
                  {renderFilterIcon(filter.key, isActive)}
                  <span>{filter.label}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                      isActive
                        ? "bg-pearl/15 text-pearl"
                        : "bg-graphite/[0.06] text-slate-text"
                    }`}
                  >
                    {filter.key === "all" && showcaseMode === "drum" && !showAllInDrum
                      ? curatedDrumItems.length
                      : filterCounts[filter.key]}
                  </span>
                </button>
              );
            })}

            {activeFilter === "all" && showcaseMode === "drum" && totalVisibleCount > curatedDrumItems.length ? (
              <button
                type="button"
                onClick={() => setShowAllInDrum(true)}
                className="soft-pill-btn shrink-0 inline-flex min-h-[38px] items-center gap-1 border border-solar/40 bg-solar/10 px-3 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-graphite hover:bg-solar/20 cursor-pointer"
              >
                <span>All {totalVisibleCount}</span>
                <ArrowRight className="h-3 w-3 text-solar" aria-hidden="true" />
              </button>
            ) : activeFilter === "all" && showcaseMode === "drum" && showAllInDrum ? (
              <button
                type="button"
                onClick={() => setShowAllInDrum(false)}
                className="soft-pill-btn shrink-0 inline-flex min-h-[38px] items-center gap-1 border border-graphite/15 bg-white/80 px-3 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-text hover:text-graphite cursor-pointer"
              >
                <span>Selected Only</span>
              </button>
            ) : null}
          </div>

          <div
            role="group"
            aria-label="Showcase layout mode"
            className="no-scrollbar glass-surface inline-flex self-start xl:self-auto shrink-0 items-center gap-0.5 overflow-x-auto rounded-xl p-1 shadow-2xs max-w-full"
          >
            {(
              [
                ["drum", "Drum"],
                ["constellation", "Orbit"],
                ["exhibition", "Shelf"],
                ["vault", "Wall"],
                ["rotary", "Deck"],
                ["grid", "Grid"],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                aria-pressed={showcaseMode === mode}
                onClick={() => setShowcaseMode(mode)}
                className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-lg px-2 sm:px-3 py-1 font-mono text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.06em] sm:tracking-[0.08em] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                  showcaseMode === mode
                    ? "bg-graphite text-pearl"
                    : "text-slate-text hover:text-graphite"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {showcaseMode === "drum" && curatedDrumItems.length > 0 ? (
          <div className="mb-10">
            <SpatialDepthDrum
              key={`drum-${activeFilter}-${showAllInDrum ? "all" : "selected"}`}
              items={curatedDrumItems}
              reducedMotion={reducedMotion}
              onScopeStation={handleScopeStation}
            />
          </div>
        ) : null}

        {showcaseMode === "constellation" && allFilteredItems.length > 0 ? (
          <div className="mb-10">
            <SpatialConstellation
              key={`constellation-${activeFilter}`}
              items={allFilteredItems}
              reducedMotion={reducedMotion}
              onScopeStation={handleScopeStation}
            />
          </div>
        ) : null}

        {showcaseMode === "exhibition" && allFilteredItems.length > 0 ? (
          <div className="mb-10">
            <SpatialExhibition
              key={`exhibition-${activeFilter}`}
              items={allFilteredItems}
              reducedMotion={reducedMotion}
              onScopeStation={handleScopeStation}
            />
          </div>
        ) : null}

        {/* Motion Master Video Cards (shown in alternate views; unified inside Drum, Constellation & Spatial Shelf) */}
        {showcaseMode !== "drum" &&
        showcaseMode !== "constellation" &&
        showcaseMode !== "exhibition" &&
        filteredVideos.length > 0 ? (
          <div className="mb-10">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate-text">
                3D Logo &amp; Brand Videos
              </p>
              <span className="font-mono text-[11px] text-slate-text">
                {reducedMotion
                  ? "Reduced motion active · Click Play to watch"
                  : "Plays automatically in view"}
              </span>
            </div>

            <SpatialReelStage
              reducedMotion={reducedMotion}
              items={filteredVideos.map((videoItem) => ({
                id: videoItem.id,
                node: (
                  <PortfolioVideoCard
                    item={videoItem}
                    reducedMotion={reducedMotion}
                    onScopeStation={handleScopeStation}
                  />
                ),
              }))}
            />
          </div>
        ) : null}

        {/* Alternate Views: Rotary Stage, Depth Wall & Grid */}
        {showcaseMode !== "drum" &&
        showcaseMode !== "constellation" &&
        showcaseMode !== "exhibition" &&
        rotaryShowcaseItems.length > 0 ? (
          <div className="mb-10">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate-text">
                Live Client Websites &amp; Brand Showcase
              </p>
            </div>

            {showcaseMode === "rotary" ? (
              <RotaryPortfolioDeck
                key={activeFilter}
                items={rotaryShowcaseItems}
                renderCard={(showcaseItem, { isCompactFlank }) => (
                  <FeaturedPortfolioCard
                    key={showcaseItem.id}
                    item={showcaseItem}
                    isCompactFlank={isCompactFlank}
                    inRotaryStage
                    onScopeStation={handleScopeStation}
                  />
                )}
              />
            ) : showcaseMode === "vault" ? (
              <SpatialVaultWall
                key={`vault-${activeFilter}`}
                items={rotaryShowcaseItems}
                reducedMotion={reducedMotion}
                onScopeStation={handleScopeStation}
              />
            ) : (
              <>
                {filteredLiveWebsites.length > 0 ? (
                  <div className={filteredOtherShowcase.length > 0 ? "mb-10" : undefined}>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate-text">
                        Live Client Websites
                      </p>
                      <span className="font-mono text-[11px] text-slate-text">
                        Real deployed sites · Click to open
                      </span>
                    </div>

                    <div className={liveWebGridClassName}>
                      {filteredLiveWebsites.map((webItem) => (
                        <FeaturedPortfolioCard
                          key={webItem.id}
                          item={webItem}
                          onScopeStation={handleScopeStation}
                        />
                      ))}
                    </div>
                  </div>
                ) : null}

                {filteredOtherShowcase.length > 0 ? (
                  <div>
                    {filteredVideos.length > 0 || filteredLiveWebsites.length > 0 ? (
                      <p className="mb-4 font-mono text-xs uppercase tracking-[0.16em] text-slate-text">
                        Brand Identity, Portals &amp; Business Tools
                      </p>
                    ) : null}

                    <div className={otherShowcaseGridClassName}>
                      {filteredOtherShowcase.map((showcaseItem) => (
                        <FeaturedPortfolioCard
                          key={showcaseItem.id}
                          item={showcaseItem}
                          isWideBanner={isSingleImageBanner}
                          onScopeStation={handleScopeStation}
                        />
                      ))}
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
