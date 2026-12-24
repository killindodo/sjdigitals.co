"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Globe,
  Layers,
  MessageCircle,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import { BRAND_CONFIG } from "@/data/brand";
import type { PortfolioItem } from "@/data/portfolio";
import { PRODUCT_FAMILY_BY_ID, type ProductFamilyId } from "@/data/services";
import { trackStudioEvent } from "@/lib/analytics";

interface SpatialExhibitionProps {
  items: readonly PortfolioItem[];
  reducedMotion: boolean;
  onScopeStation: (item: PortfolioItem) => void;
}

const ACCENT_BY_FAMILY: Record<
  ProductFamilyId,
  { readonly glow: string; readonly dot: string; readonly bar: string }
> = {
  "web-digital-menus": {
    glow: "rgba(56, 189, 248, 0.28)",
    dot: "bg-sky-500",
    bar: "bg-sky-500",
  },
  "nfc-smart-cards": {
    glow: "rgba(168, 85, 247, 0.26)",
    dot: "bg-violet-500",
    bar: "bg-violet-500",
  },
  "brand-print-identity": {
    glow: "rgba(245, 158, 11, 0.30)",
    dot: "bg-amber-500",
    bar: "bg-amber-500",
  },
  "local-growth-listings": {
    glow: "rgba(16, 185, 129, 0.26)",
    dot: "bg-emerald-500",
    bar: "bg-emerald-500",
  },
  "digital-invites-creatives": {
    glow: "rgba(234, 88, 12, 0.28)",
    dot: "bg-orange-500",
    bar: "bg-orange-500",
  },
};

function getHostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function buildInquiryHref(item: PortfolioItem): string {
  const station = PRODUCT_FAMILY_BY_ID[item.familyId];
  const msg = `Hi Suryajyoti Digitals, I explored "${item.title}" in your spatial archive and want something similar (${station.title}).`;
  return `${BRAND_CONFIG.whatsappBaseUrl}?text=${encodeURIComponent(msg)}`;
}

function getPreviewThumb(item: PortfolioItem): string {
  if (item.mediaType === "video") return item.poster;
  return item.imageSrc ?? "/media/fulllogo-with-bg.webp";
}

function isLogoItem(item: PortfolioItem): boolean {
  return (
    item.mediaType === "image" &&
    (item.id.includes("logo") || item.id.includes("crest"))
  );
}

/**
 * Spatial Exhibition:
 * Acrylic Specimen Spine Rail (left) + Floating 3D Glass Plinth over a perspective
 * drafting-grid floor (right) + compact curved thumbnail tray below.
 *
 * Unifies videos, live websites, brand marks, NFC cards, and digital invites inside
 * ONE GPU-light spatial studio desk (pure CSS transform/perspective, zero blur-3xl).
 */
export function SpatialExhibition({
  items,
  reducedMotion,
  onScopeStation,
}: SpatialExhibitionProps) {
  const stageId = useId();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [isInView, setIsInView] = useState(false);
  const [docHidden, setDocHidden] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const plinthRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const count = items.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;
  const activeItem = items[safeIndex] ?? null;

  useEffect(() => {
    const handleVisibility = () => setDocHidden(document.hidden);
    handleVisibility();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => setIsInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Auto-play active video only while visible, tab active, and motion is permitted
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !activeItem || activeItem.mediaType !== "video") return;
    if (!reducedMotion && isInView && !docHidden && isVideoPlaying) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [activeItem, docHidden, isInView, isVideoPlaying, reducedMotion]);

  const selectIndex = useCallback(
    (next: number) => {
      if (count === 0) return;
      const wrapped = ((next % count) + count) % count;
      setActiveIndex(wrapped);
      const chosen = items[wrapped];
      if (chosen) {
        trackStudioEvent("portfolio_item_view", {
          portfolio_id: chosen.id,
          service_category: chosen.familyId,
        });
      }
      if (chosen?.mediaType === "video") {
        setIsVideoPlaying(!reducedMotion);
      }
    },
    [count, items, reducedMotion],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (count <= 1) return;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      selectIndex(safeIndex + 1);
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      selectIndex(safeIndex - 1);
    }
  };

  const handlePlinthPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !plinthRef.current) return;
    const rect = plinthRef.current.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    plinthRef.current.style.setProperty("--exh-ry", `${(nx * 5.5).toFixed(2)}deg`);
    plinthRef.current.style.setProperty("--exh-rx", `${(-ny * 4.5).toFixed(2)}deg`);
    plinthRef.current.style.setProperty("--exh-mx", `${((nx + 0.5) * 100).toFixed(1)}%`);
    plinthRef.current.style.setProperty("--exh-my", `${((ny + 0.5) * 100).toFixed(1)}%`);
  };

  const handlePlinthPointerLeave = () => {
    if (!plinthRef.current) return;
    plinthRef.current.style.setProperty("--exh-ry", "0deg");
    plinthRef.current.style.setProperty("--exh-rx", "0deg");
    plinthRef.current.style.setProperty("--exh-mx", "50%");
    plinthRef.current.style.setProperty("--exh-my", "32%");
  };

  if (!activeItem) return null;

  const accent = ACCENT_BY_FAMILY[activeItem.familyId];
  const station = PRODUCT_FAMILY_BY_ID[activeItem.familyId];
  const hostLabel = activeItem.liveUrl ? getHostLabel(activeItem.liveUrl) : null;
  const isLogo = isLogoItem(activeItem);
  const counterLabel = `${String(safeIndex + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`;

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Spatial portfolio exhibition"
      className="relative rounded-[32px] border border-white/70 bg-white/38 p-4 sm:p-6 lg:p-8 shadow-[0_28px_80px_-28px_rgba(17,19,24,0.20),inset_0_1px_0_rgba(255,255,255,0.85)] overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
    >
      {/* Perspective Drafting-Grid Floor Plane (pure CSS linear-gradient, zero blur overhead) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] opacity-[0.42]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(17,19,24,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,19,24,0.08) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          transform: "perspective(680px) rotateX(62deg) scale(1.25)",
          transformOrigin: "bottom center",
          maskImage: "linear-gradient(to top, rgba(0,0,0,0.85), transparent 88%)",
          WebkitMaskImage: "linear-gradient(to top, rgba(0,0,0,0.85), transparent 88%)",
        }}
      />

      {/* Ambient feathered color wash tied to selected discipline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-6%] top-[-10%] h-[420px] w-[55%] rounded-full transition-colors duration-500"
        style={{
          background: `radial-gradient(ellipse at center, ${accent.glow} 0%, transparent 68%)`,
        }}
      />

      {/* Main Split Spatial Studio Desk */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-stretch">
        {/* RIGHT FIRST ON MOBILE, RIGHT ON DESKTOP: Floating 3D Glass Inspection Plinth */}
        <div
          className="order-1 lg:order-2 lg:col-span-8 flex flex-col justify-between min-w-0"
          style={{ perspective: "1400px" }}
        >
          {/* Floating Monolith Frame */}
          <div
            ref={plinthRef}
            onPointerMove={handlePlinthPointerMove}
            onPointerLeave={handlePlinthPointerLeave}
            className="group relative flex-1 will-change-transform"
          >
            <div
              className="relative rounded-[28px] border border-white/80 bg-pearl/94 p-3 sm:p-4 shadow-[0_32px_72px_-24px_rgba(17,19,24,0.26),inset_0_1px_0_rgba(255,255,255,0.95)] transition-transform duration-200 ease-out"
              style={{
                transform: reducedMotion
                  ? undefined
                  : "perspective(1300px) rotateX(var(--exh-rx, 0deg)) rotateY(var(--exh-ry, 0deg))",
                transformStyle: "preserve-3d",
              }}
            >
              {/* Specular Glare Tracking Pointer (no blur filter) */}
              {!reducedMotion ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-30 rounded-[28px] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  style={{
                    background:
                      "radial-gradient(420px circle at var(--exh-mx, 50%) var(--exh-my, 32%), rgba(255,255,255,0.28), transparent 70%)",
                  }}
                />
              ) : null}

              {/* Top Hardware Telemetry Bar inside Monolith */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`inline-block h-2 w-2 rounded-full shrink-0 ${accent.dot}`}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-graphite truncate">
                    {station.title}
                  </span>
                  {hostLabel ? (
                    <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-graphite/6 px-2.5 py-0.5 font-mono text-[10px] text-slate-text">
                      <Globe className="h-2.5 w-2.5 text-solar" aria-hidden="true" />
                      <span>{hostLabel}</span>
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-[11px] tabular-nums font-semibold text-slate-text px-1.5">
                    {counterLabel}
                  </span>
                  {count > 1 ? (
                    <>
                      <button
                        type="button"
                        onClick={() => selectIndex(safeIndex - 1)}
                        aria-label="Previous project"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-graphite/12 bg-white text-graphite transition-colors hover:bg-graphite hover:text-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => selectIndex(safeIndex + 1)}
                        aria-label="Next project"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-graphite/12 bg-white text-graphite transition-colors hover:bg-graphite hover:text-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </>
                  ) : null}
                </div>
              </div>

              {/* Active Specimen Media Window */}
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[20px] border border-graphite/10 bg-graphite/5">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeItem.id}
                    initial={
                      reducedMotion
                        ? false
                        : { opacity: 0, scale: 0.965, y: 12 }
                    }
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={
                      reducedMotion
                        ? undefined
                        : { opacity: 0, scale: 1.02, y: -10 }
                    }
                    transition={
                      reducedMotion
                        ? { duration: 0.01 }
                        : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }
                    }
                    className="relative h-full w-full"
                  >
                    {activeItem.mediaType === "video" ? (
                      <>
                        <video
                          ref={videoRef}
                          poster={activeItem.poster}
                          muted={isMuted}
                          loop
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover"
                        >
                          <source src={activeItem.videoSrc} type="video/mp4" />
                          {activeItem.fallbackVideoSrc ? (
                            <source src={activeItem.fallbackVideoSrc} type="video/mp4" />
                          ) : null}
                        </video>
                        <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setIsVideoPlaying((p) => !p)}
                            aria-label={isVideoPlaying ? "Pause video" : "Play video"}
                            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-graphite/85 px-3 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-pearl shadow-md hover:bg-graphite cursor-pointer"
                          >
                            {isVideoPlaying ? (
                              <Pause className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                            ) : (
                              <Play className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                            )}
                            <span>{isVideoPlaying ? "Pause" : "Play"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsMuted((m) => !m)}
                            aria-label={isMuted ? "Unmute video" : "Mute video"}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-graphite/85 text-pearl shadow-md hover:bg-graphite cursor-pointer"
                          >
                            {isMuted ? (
                              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </>
                    ) : (
                      <Image
                        src={activeItem.imageSrc ?? "/media/fulllogo-with-bg.webp"}
                        alt={activeItem.title}
                        fill
                        sizes="(max-width: 1024px) 95vw, 60vw"
                        className={
                          isLogo
                            ? "object-contain p-8 sm:p-12 bg-white"
                            : "object-cover object-top"
                        }
                      />
                    )}
                  </motion.div>
                </AnimatePresence>

                {/* Floating live indicator pill on bottom-left */}
                <div className="pointer-events-none absolute bottom-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-pearl/92 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-graphite shadow-sm">
                  {activeItem.mediaType === "video" ? (
                    <Film className="h-3 w-3 text-solar" aria-hidden="true" />
                  ) : activeItem.liveUrl ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                  ) : (
                    <Layers className="h-3 w-3 text-solar" aria-hidden="true" />
                  )}
                  <span>
                    {activeItem.mediaType === "video"
                      ? "Motion Reel"
                      : activeItem.liveUrl
                        ? "Live Client Site"
                        : activeItem.category}
                  </span>
                </div>
              </div>

              {/* Active Project Details & Action Dock */}
              <div className="mt-4 px-1 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-sans text-xl sm:text-2xl font-semibold tracking-tight text-graphite">
                      {activeItem.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-text max-w-2xl">
                      {activeItem.summary}
                    </p>
                  </div>
                </div>

                <ul className="flex flex-wrap gap-2">
                  {activeItem.highlights.map((bullet) => (
                    <li
                      key={bullet}
                      className="inline-flex items-center gap-1.5 rounded-full border border-graphite/10 bg-white/85 px-3 py-1 text-xs text-graphite"
                    >
                      <Check className="h-3 w-3 text-solar shrink-0" aria-hidden="true" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-graphite/10">
                  {activeItem.liveUrl ? (
                    <a
                      href={activeItem.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-2 bg-graphite px-5 py-2 text-xs sm:text-sm font-semibold text-pearl shadow-xs hover:bg-graphite/95"
                    >
                      <ExternalLink className="h-4 w-4 text-solar" aria-hidden="true" />
                      <span>Visit Live Site</span>
                    </a>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => onScopeStation(activeItem)}
                    className={`soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-2 px-5 py-2 text-xs sm:text-sm font-semibold cursor-pointer ${
                      activeItem.liveUrl
                        ? "border border-graphite/15 bg-white text-graphite hover:bg-graphite/5"
                        : "bg-graphite text-pearl hover:bg-graphite/95"
                    }`}
                  >
                    <span>{activeItem.liveUrl ? "Get Similar Site" : "Customize & Price"}</span>
                    <ArrowRight className="h-4 w-4 text-solar" aria-hidden="true" />
                  </button>

                  <a
                    href={buildInquiryHref(activeItem)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-1.5 border border-graphite/15 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-graphite hover:bg-graphite/5"
                  >
                    <MessageCircle className="h-4 w-4 text-solar" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Grounded Elliptical Floor Shadow (pure radial gradient) */}
            <div
              aria-hidden="true"
              className="pointer-events-none mx-auto mt-3 h-5 w-[78%] rounded-full opacity-60"
              style={{
                background:
                  "radial-gradient(ellipse at center, rgba(17,19,24,0.24) 0%, rgba(17,19,24,0.05) 55%, transparent 78%)",
              }}
            />
          </div>
        </div>

        {/* LEFT ON DESKTOP: Acrylic Specimen Blade Spine Rail */}
        <div className="order-2 lg:order-1 lg:col-span-4 flex flex-col min-w-0">
          <div className="mb-2.5 flex items-center justify-between px-1">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-text">
              Specimen Index ({count})
            </span>
            <span className="font-mono text-[10px] text-slate-text hidden lg:inline">
              ↑ ↓ Keys
            </span>
          </div>

          <div
            role="listbox"
            aria-label="Select a project to inspect"
            className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-x-hidden lg:overflow-y-auto lg:max-h-[620px] pb-2 lg:pb-0 lg:pr-2.5 snap-x lg:snap-none"
          >
            {items.map((item, idx) => {
              const isSelected = idx === safeIndex;
              const itemAccent = ACCENT_BY_FAMILY[item.familyId];
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => selectIndex(idx)}
                  className={`relative shrink-0 lg:shrink w-[230px] lg:w-full min-w-0 snap-start flex items-center gap-3 rounded-2xl border p-2.5 text-left transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                    isSelected
                      ? "border-graphite/20 bg-graphite text-pearl shadow-[0_14px_28px_-12px_rgba(17,19,24,0.45)] lg:translate-x-1"
                      : "border-white/70 bg-white/62 text-graphite hover:bg-white/90 hover:border-graphite/15"
                  }`}
                >
                  {isSelected ? (
                    <motion.span
                      layoutId={`exhibition-active-bar-${stageId}`}
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 380, damping: 32 }
                      }
                      aria-hidden="true"
                      className={`absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full ${itemAccent.bar}`}
                    />
                  ) : null}

                  <div className="relative h-11 w-14 shrink-0 overflow-hidden rounded-xl border border-black/10 bg-white">
                    <Image
                      src={getPreviewThumb(item)}
                      alt=""
                      fill
                      sizes="56px"
                      className={isLogoItem(item) ? "object-contain p-1" : "object-cover object-top"}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-mono text-[10px] tabular-nums ${
                          isSelected ? "text-solar" : "text-slate-text"
                        }`}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={`truncate font-mono text-[9.5px] uppercase tracking-[0.1em] ${
                          isSelected ? "text-pearl/70" : "text-slate-text"
                        }`}
                      >
                        {item.mediaType === "video"
                          ? "Motion"
                          : item.liveUrl
                            ? "Live Web"
                            : "Studio"}
                      </span>
                    </div>
                    <div className="truncate text-xs sm:text-[13px] font-semibold mt-0.5">
                      {item.title}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Perspectived Thumbnail Tray */}
      {count > 2 ? (
        <div className="relative z-10 mt-6 pt-5 border-t border-graphite/10">
          <div className="flex items-center justify-center gap-2 overflow-x-auto pb-1">
            {items.map((item, idx) => {
              const isSelected = idx === safeIndex;
              return (
                <button
                  key={`tray-${item.id}`}
                  type="button"
                  onClick={() => selectIndex(idx)}
                  aria-label={`Inspect ${item.title}`}
                  className={`relative h-11 w-16 shrink-0 overflow-hidden rounded-xl border transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                    isSelected
                      ? "border-solar ring-2 ring-solar/40 -translate-y-1 scale-105 shadow-md"
                      : "border-white/70 opacity-65 hover:opacity-100 hover:-translate-y-0.5"
                  }`}
                >
                  <Image
                    src={getPreviewThumb(item)}
                    alt=""
                    fill
                    sizes="64px"
                    className={isLogoItem(item) ? "object-contain bg-white p-1" : "object-cover object-top"}
                  />
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
