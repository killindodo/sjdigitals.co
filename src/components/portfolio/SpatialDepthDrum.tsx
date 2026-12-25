"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Expand,
  Film,
  MessageCircle,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { BRAND_CONFIG } from "@/data/brand";
import type { PortfolioItem } from "@/data/portfolio";
import { PRODUCT_FAMILY_BY_ID, type ProductFamilyId } from "@/data/services";
import { trackStudioEvent } from "@/lib/analytics";

gsap.registerPlugin(ScrollTrigger);

export interface SpatialDepthDrumProps {
  readonly items: readonly PortfolioItem[];
  readonly reducedMotion: boolean;
  readonly onScopeStation: (item: PortfolioItem) => void;
}

const FAMILY_BADGE_COLORS: Record<ProductFamilyId, string> = {
  "web-digital-menus": "#0284C7",
  "nfc-smart-cards": "#7C3AED",
  "brand-print-identity": "#D97706",
  "local-growth-listings": "#059669",
  "digital-invites-creatives": "#EA580C",
};

function getHostLabel(url?: string): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function isLogoItem(item: PortfolioItem): boolean {
  return (
    item.mediaType === "image" &&
    (item.id.includes("logo") || item.id.includes("crest"))
  );
}

function getImageSrc(item: PortfolioItem): string {
  if (item.mediaType === "video") return item.poster;
  return item.imageSrc ?? item.poster ?? "/media/fulllogo-with-bg.webp";
}

function buildInquiryHref(item: PortfolioItem): string {
  const station = PRODUCT_FAMILY_BY_ID[item.familyId];
  const msg = `Hi Suryajyoti Digitals, I viewed "${item.title}" in your client showcase and want something similar (${station.title}).`;
  return `${BRAND_CONFIG.whatsappBaseUrl}?text=${encodeURIComponent(msg)}`;
}

function DrumMediaPlate({
  item,
  isActive,
  onExpand,
}: {
  readonly item: PortfolioItem;
  readonly isActive: boolean;
  readonly onExpand: (item: PortfolioItem, trigger: HTMLElement | null) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (!isActive && !vid.paused) {
      vid.pause();
    }
  }, [isActive]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting && !vid.paused) {
            vid.pause();
          }
        }
      },
      { threshold: 0.2 },
    );
    io.observe(vid);
    return () => io.disconnect();
  }, []);

  const isLogo = isLogoItem(item);
  const host = getHostLabel(item.liveUrl);
  const badgeColor = FAMILY_BADGE_COLORS[item.familyId];
  const logoBg = item.id.includes("misefilms") ? "bg-[#F1EDE4]" : "bg-white";

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      vid.pause();
    }
  };

  const toggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setMuted(vid.muted);
  };

  return (
    <div
      className={`relative h-full w-full overflow-hidden ${
        isLogo ? `${logoBg} p-8 sm:p-10` : "bg-[#111318]"
      }`}
    >
      {item.mediaType === "video" ? (
        <>
          <video
            ref={videoRef}
            src={item.videoSrc}
            poster={item.poster}
            muted={muted}
            loop
            playsInline
            preload="none"
            aria-label={item.title}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-graphite/85 via-graphite/35 to-transparent p-3.5 sm:p-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? `Pause ${item.title}` : `Play ${item.title}`}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-pearl text-graphite shadow-md transition-transform hover:scale-105 cursor-pointer"
              >
                {playing ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4 translate-x-[1px]" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? "Unmute video" : "Mute video"}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-graphite/60 text-pearl hover:bg-graphite/85 cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4 text-solar" aria-hidden="true" />
                )}
              </button>
            </div>
            <button
              type="button"
              onClick={(e) => onExpand(item, e.currentTarget)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/30 bg-graphite/65 px-3.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-pearl hover:bg-graphite/90 cursor-pointer"
            >
              <Expand className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Expand</span>
            </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={(e) => onExpand(item, e.currentTarget)}
          aria-label={`Inspect ${item.title}`}
          className="group/media relative block h-full w-full cursor-pointer"
        >
          <Image
            src={getImageSrc(item)}
            alt={item.title}
            fill
            sizes="(max-width: 1024px) 84vw, 500px"
            className={`transition-transform duration-500 group-hover/media:scale-[1.03] ${
              isLogo ? "object-contain p-6 sm:p-8" : "object-cover object-top"
            }`}
          />
          {!isLogo ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-graphite/45 via-graphite/10 to-transparent"
            />
          ) : null}
          {host ? (
            <span className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-1 rounded-full bg-graphite/86 px-3 py-1 font-mono text-[10.5px] text-pearl shadow-sm">
              <span>{host}</span>
              <ArrowUpRight className="h-3 w-3 text-solar" aria-hidden="true" />
            </span>
          ) : (
            <span className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-1 rounded-full border border-white/35 bg-graphite/75 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-pearl opacity-90 transition-opacity group-hover/media:opacity-100">
              <Expand className="h-3 w-3" aria-hidden="true" />
              <span>Inspect</span>
            </span>
          )}
        </button>
      )}

      {/* Top category badge */}
      <span
        className="pointer-events-none absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-white shadow-sm"
        style={{ backgroundColor: badgeColor }}
      >
        {item.mediaType === "video" ? (
          <Film className="h-3 w-3" aria-hidden="true" />
        ) : null}
        <span>{item.mediaType === "web" ? "Live Site" : item.mediaType}</span>
      </span>
    </div>
  );
}

export function SpatialDepthDrum({
  items,
  reducedMotion,
  onScopeStation,
}: SpatialDepthDrumProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const plateRefs = useRef<(HTMLDivElement | null)[]>([]);
  const numeralRef = useRef<HTMLSpanElement | null>(null);
  const scrubberRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const safeActiveIndex = Math.min(activeIndex, Math.max(0, items.length - 1));
  const usePinnedDrum = !reducedMotion && items.length > 1;

  // Dynamic scroll height scaled to filtered item count so scrolling always feels crisp
  const drumHeightStyle = useMemo(() => {
    const vh = Math.max(220, Math.min(620, items.length * 46));
    return { height: `${vh}svh` };
  }, [items.length]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || !usePinnedDrum) return;

    const total = items.length;
    const denom = Math.max(1, total - 1);

    const updateDrum = (progress: number) => {
      const floatIdx = progress * denom;
      const nearest = Math.round(floatIdx);
      setActiveIndex((prev) => (prev === nearest ? prev : nearest));

      plateRefs.current.forEach((el, i) => {
        if (!el) return;
        const delta = i - floatIdx;
        const absD = Math.abs(delta);
        const clamped = Math.max(-2.2, Math.min(2.2, delta));

        // Signature wide cylindrical 3D depth orbit (solid center card, zero bleed-through)
        const tx = clamped * 70;
        const tz = -Math.pow(absD, 1.25) * 340;
        const ry = clamped * -30;
        const sc = Math.max(0.68, 1 - absD * 0.18);
        const op = absD < 0.44 ? 1 : Math.max(0, 1 - (absD - 0.44) * 1.05);
        const blur = Math.min(5, Math.max(0, (absD - 0.25) * 3.8));

        el.style.transform = `translate3d(${tx.toFixed(2)}%, -50%, ${tz.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
        el.style.opacity = `${op.toFixed(3)}`;
        el.style.filter = blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : "none";
        el.style.zIndex = `${Math.round(40 - absD * 10)}`;
        el.style.pointerEvents = absD < 0.45 ? "auto" : "none";
      });

      if (numeralRef.current) {
        const yShift = ((floatIdx % 1) - 0.5) * 18;
        numeralRef.current.style.transform = `translate3d(0, ${yShift.toFixed(1)}px, 0)`;
      }
    };

    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", () => {
      updateDrum(0);
      ScrollTrigger.create({
        trigger: wrap,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.45,
        onUpdate: (self) => updateDrum(self.progress),
      });
    });

    return () => mm.revert();
  }, [items.length, usePinnedDrum]);

  // Keep active pill scrolled smoothly into view in the bottom scrubber
  useEffect(() => {
    const rail = scrubberRef.current;
    if (!rail) return;
    const btn = rail.querySelector<HTMLButtonElement>(
      `[data-drum-pill="${safeActiveIndex}"]`,
    );
    if (!btn) return;
    const targetLeft =
      btn.offsetLeft - rail.clientWidth / 2 + btn.clientWidth / 2;
    rail.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
  }, [safeActiveIndex]);

  const jumpToIndex = useCallback(
    (index: number) => {
      const clampedIdx = Math.max(0, Math.min(items.length - 1, index));
      setActiveIndex(clampedIdx);

      const wrap = wrapRef.current;
      if (!wrap || !usePinnedDrum || window.innerWidth < 1024) return;
      const totalScroll = Math.max(1, wrap.offsetHeight - window.innerHeight);
      const top = wrap.getBoundingClientRect().top + window.scrollY;
      const targetY =
        top + (clampedIdx / Math.max(1, items.length - 1)) * totalScroll;
      window.scrollTo({ top: targetY, behavior: "smooth" });
    },
    [items.length, usePinnedDrum],
  );

  const openLightbox = useCallback((item: PortfolioItem, trigger: HTMLElement | null) => {
    trackStudioEvent("portfolio_item_view", {
      portfolio_id: item.id,
      service_category: item.familyId,
    });
    triggerRef.current = trigger;
    setExpandedId(item.id);
  }, []);

  const closeLightbox = useCallback(() => {
    setExpandedId(null);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  const stepLightbox = useCallback(
    (delta: number) => {
      const idx = items.findIndex((i) => i.id === expandedId);
      if (idx === -1) return;
      const next = (idx + delta + items.length) % items.length;
      setExpandedId(items[next].id);
    },
    [expandedId, items],
  );

  const expanded = useMemo(
    () => (expandedId ? items.find((i) => i.id === expandedId) ?? null : null),
    [expandedId, items],
  );

  useEffect(() => {
    if (!expanded) return;
    closeBtnRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowRight") stepLightbox(1);
      else if (e.key === "ArrowLeft") stepLightbox(-1);
      else if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], video[controls], [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded, closeLightbox, stepLightbox]);

  if (items.length === 0) return null;

  const activeItem = items[safeActiveIndex] ?? items[0];

  return (
    <div className="relative">
      {/* DESKTOP (lg+): Pinned 3D Cylindrical Depth Drum */}
      {usePinnedDrum ? (
        <div
          ref={wrapRef}
          className="relative hidden lg:block -mx-6 xl:-mx-10"
          style={drumHeightStyle}
        >
          <div className="sticky top-0 flex h-[100svh] w-full flex-col justify-between overflow-hidden px-6 pt-[104px] pb-7 xl:px-10 xl:pt-[110px]">
            {/* Ambient Giant Watermark Numeral */}
            <span
              ref={numeralRef}
              aria-hidden="true"
              className="pointer-events-none select-none absolute right-[4%] top-[14%] font-display text-[clamp(11rem,22vw,21rem)] font-bold leading-none tracking-[-0.06em] text-graphite/[0.045]"
            >
              {String(safeActiveIndex + 1).padStart(2, "0")}
            </span>

            {/* Subtle top telemetry rail */}
            <div className="relative z-40 mx-auto flex w-full max-w-7xl items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-text">
                <span className="h-2 w-2 rounded-full bg-solar" aria-hidden="true" />
                <span className="text-graphite font-semibold tabular-nums">
                  {String(safeActiveIndex + 1).padStart(2, "0")} /{" "}
                  {String(items.length).padStart(2, "0")}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[360px]">{activeItem.category}</span>
              </div>

              <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-slate-text">
                Scroll to revolve · Click any plate to expand
              </span>
            </div>

            {/* 3D Perspective Stage */}
            <div
              className="relative mx-auto my-auto h-[58vh] min-h-[420px] max-h-[520px] w-full max-w-7xl"
              style={{
                perspective: "1700px",
                perspectiveOrigin: "50% 50%",
                transformStyle: "preserve-3d",
              }}
            >
              {items.map((item, i) => {
                const station = PRODUCT_FAMILY_BY_ID[item.familyId];
                const isActive = i === safeActiveIndex;

                return (
                  <div
                    key={item.id}
                    ref={(el) => {
                      plateRefs.current[i] = el;
                    }}
                    className="absolute top-1/2 left-1/2 h-full w-[82%] max-w-[960px] -translate-x-1/2 will-change-transform"
                    style={{ transformStyle: "preserve-3d" }}
                  >
                    <article className="grid h-full grid-cols-12 overflow-hidden rounded-[28px] border border-graphite/12 bg-white shadow-[0_38px_90px_-30px_rgba(17,19,24,0.24)]">
                      {/* Left Media Plate */}
                      <div className="col-span-6 h-full overflow-hidden border-r border-graphite/[0.08]">
                        <DrumMediaPlate
                          item={item}
                          isActive={isActive}
                          onExpand={openLightbox}
                        />
                      </div>

                      {/* Right Editorial Detail Panel */}
                      <div className="col-span-6 flex h-full flex-col justify-between p-7 xl:p-9">
                        <div>
                          <div className="flex items-center justify-between gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-slate-text">
                            <span className="truncate">{item.category}</span>
                            <span className="shrink-0 rounded-md border border-graphite/10 bg-graphite/[0.04] px-2 py-0.5 text-graphite">
                              {station.title}
                            </span>
                          </div>

                          <h3 className="mt-4 font-display text-2xl xl:text-[1.85rem] font-semibold leading-[1.12] tracking-[-0.025em] text-graphite">
                            {item.title}
                          </h3>

                          <p className="mt-3 text-sm leading-relaxed text-slate-text">
                            {item.summary}
                          </p>

                          <ul
                            className="mt-5 space-y-2 border-t border-graphite/[0.08] pt-4"
                            aria-label={`${item.title} highlights`}
                          >
                            {item.highlights.map((highlight) => (
                              <li
                                key={highlight}
                                className="flex items-center gap-2 text-xs font-medium text-graphite"
                              >
                                <Check
                                  className="h-3.5 w-3.5 shrink-0 text-solar"
                                  aria-hidden="true"
                                />
                                <span className="truncate">{highlight}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Actions */}
                        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-graphite/[0.08] pt-5">
                          {item.mediaType === "web" && item.liveUrl ? (
                            <>
                              <a
                                href={item.liveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() =>
                                  trackStudioEvent("portfolio_item_view", {
                                    portfolio_id: item.id,
                                    service_category: item.familyId,
                                  })
                                }
                                className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-1.5 bg-graphite px-5 py-2 text-xs font-semibold text-pearl shadow-sm hover:bg-graphite/90"
                              >
                                <span>Visit Live Site</span>
                                <ArrowUpRight
                                  className="h-3.5 w-3.5 text-solar"
                                  aria-hidden="true"
                                />
                              </a>
                              <button
                                type="button"
                                onClick={() => onScopeStation(item)}
                                className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-1.5 border border-graphite/15 bg-pearl px-4 py-2 text-xs font-semibold text-graphite hover:bg-white cursor-pointer"
                              >
                                <span>Get Similar</span>
                                <ArrowRight
                                  className="h-3.5 w-3.5 text-solar"
                                  aria-hidden="true"
                                />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => onScopeStation(item)}
                                className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-1.5 bg-graphite px-5 py-2 text-xs font-semibold text-pearl shadow-sm hover:bg-graphite/90 cursor-pointer"
                              >
                                <span>Customize &amp; Price</span>
                                <ArrowRight
                                  className="h-3.5 w-3.5 text-solar"
                                  aria-hidden="true"
                                />
                              </button>
                              <a
                                href={buildInquiryHref(item)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() =>
                                  trackStudioEvent("portfolio_item_view", {
                                    portfolio_id: item.id,
                                    service_category: item.familyId,
                                  })
                                }
                                className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-1.5 border border-graphite/15 bg-pearl px-4 py-2 text-xs font-semibold text-graphite hover:bg-white"
                              >
                                <MessageCircle
                                  className="h-3.5 w-3.5 text-solar"
                                  aria-hidden="true"
                                />
                                <span>WhatsApp</span>
                              </a>
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>

            {/* Bottom Interactive Chapter Scrubber */}
            <div className="relative z-40 mx-auto flex w-full max-w-4xl items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => jumpToIndex(safeActiveIndex - 1)}
                disabled={safeActiveIndex === 0}
                aria-label="Previous project"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-graphite/15 bg-white text-graphite shadow-2xs transition-colors hover:bg-graphite hover:text-pearl disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <div
                ref={scrubberRef}
                role="tablist"
                aria-label="Jump to project slide"
                className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-full border border-graphite/10 bg-white/85 px-2 py-1.5 shadow-2xs backdrop-blur-md"
              >
                {items.map((item, idx) => {
                  const selected = idx === safeActiveIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      data-drum-pill={idx}
                      aria-selected={selected}
                      aria-label={`${idx + 1}. ${item.title}`}
                      onClick={() => jumpToIndex(idx)}
                      className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[10.5px] font-semibold tabular-nums transition-colors cursor-pointer ${
                        selected
                          ? "bg-graphite text-pearl shadow-xs"
                          : "text-slate-text hover:bg-graphite/[0.06] hover:text-graphite"
                      }`}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => jumpToIndex(safeActiveIndex + 1)}
                disabled={safeActiveIndex >= items.length - 1}
                aria-label="Next project"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-graphite/15 bg-white text-graphite shadow-2xs transition-colors hover:bg-graphite hover:text-pearl disabled:opacity-35 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* MOBILE / TABLET (< lg) OR Reduced-Motion / Single-Item Fallback */}
      <div className={usePinnedDrum ? "lg:hidden" : "block"}>
        <div className="mb-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-slate-text">
          <span>
            {String(items.length).padStart(2, "0")} Shipped Works
          </span>
          <span>{items.length > 1 ? "Swipe to browse →" : ""}</span>
        </div>

        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
          {items.map((item, idx) => {
            const station = PRODUCT_FAMILY_BY_ID[item.familyId];
            return (
              <article
                key={item.id}
                className={`${
                  items.length === 1
                    ? "w-full max-w-4xl"
                    : "w-[86vw] max-w-[410px] shrink-0 snap-center"
                } flex flex-col overflow-hidden rounded-[26px] border border-graphite/12 bg-white shadow-[0_22px_54px_-24px_rgba(17,19,24,0.2)]`}
              >
                <div className="relative aspect-[16/11] w-full overflow-hidden border-b border-graphite/[0.08]">
                  <DrumMediaPlate
                    item={item}
                    isActive
                    onExpand={openLightbox}
                  />
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-text">
                    <span className="truncate">
                      {String(idx + 1).padStart(2, "0")} · {item.category}
                    </span>
                    <span className="shrink-0 text-graphite">{station.title}</span>
                  </div>

                  <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-graphite">
                    {item.title}
                  </h3>

                  <p className="mt-1.5 line-clamp-2 text-xs sm:text-sm leading-relaxed text-slate-text">
                    {item.summary}
                  </p>

                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                    {item.mediaType === "web" && item.liveUrl ? (
                      <a
                        href={item.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="soft-pill-btn inline-flex min-h-[42px] items-center gap-1.5 bg-graphite px-4 py-1.5 text-xs font-semibold text-pearl"
                      >
                        <span>Visit Live Site</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 text-solar"
                          aria-hidden="true"
                        />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onScopeStation(item)}
                        className="soft-pill-btn inline-flex min-h-[42px] items-center gap-1.5 bg-graphite px-4 py-1.5 text-xs font-semibold text-pearl cursor-pointer"
                      >
                        <span>Customize &amp; Price</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 text-solar"
                          aria-hidden="true"
                        />
                      </button>
                    )}

                    <a
                      href={buildInquiryHref(item)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="soft-pill-btn inline-flex min-h-[42px] items-center gap-1.5 border border-graphite/15 bg-pearl px-3.5 py-1.5 text-xs font-medium text-graphite"
                    >
                      <MessageCircle
                        className="h-3.5 w-3.5 text-solar"
                        aria-hidden="true"
                      />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Accessible Full-Screen Lightbox */}
      <AnimatePresence>
        {expanded ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={closeLightbox}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-graphite/88 p-4 backdrop-blur-xl sm:p-6"
          >
            <motion.div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="drum-lightbox-title"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[26px] border border-white/20 bg-white text-graphite shadow-2xl"
            >
              <div className="flex items-center justify-between gap-4 border-b border-graphite/10 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-solar">
                    {expanded.category}
                  </p>
                  <h3
                    id="drum-lightbox-title"
                    className="truncate font-display text-lg font-semibold text-graphite"
                  >
                    {expanded.title}
                  </h3>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => stepLightbox(-1)}
                    aria-label="Previous project"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-graphite/15 hover:bg-graphite/5 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepLightbox(1)}
                    aria-label="Next project"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-graphite/15 hover:bg-graphite/5 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    ref={closeBtnRef}
                    type="button"
                    onClick={closeLightbox}
                    aria-label="Close inspector"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-graphite text-pearl hover:bg-graphite/90 cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div
                className={`relative h-[50vh] max-h-[460px] w-full overflow-hidden border-b border-graphite/10 ${
                  isLogoItem(expanded)
                    ? expanded.id.includes("misefilms")
                      ? "bg-[#F1EDE4]"
                      : "bg-white"
                    : "bg-[#111318]"
                }`}
              >
                {expanded.mediaType === "video" && expanded.videoSrc ? (
                  <video
                    key={expanded.id}
                    src={expanded.videoSrc}
                    poster={expanded.poster}
                    controls
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <Image
                    src={getImageSrc(expanded)}
                    alt={expanded.title}
                    fill
                    sizes="(max-width: 1024px) 95vw, 900px"
                    className="object-contain p-4"
                  />
                )}
              </div>

              <div className="overflow-y-auto p-5 sm:p-6">
                <p className="text-sm sm:text-base leading-relaxed text-slate-text">
                  {expanded.summary}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-2">
                    {expanded.highlights.map((h) => (
                      <span
                        key={h}
                        className="rounded-lg border border-graphite/10 bg-pearl px-2.5 py-1 font-mono text-[11px] text-graphite"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                  {expanded.liveUrl ? (
                    <a
                      href={expanded.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-graphite px-5 text-xs font-semibold text-pearl hover:bg-graphite/90"
                    >
                      <span>Visit {getHostLabel(expanded.liveUrl)}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
