"use client";

import {
  useCallback,
  useEffect,
  useMemo,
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
  Compass,
  ExternalLink,
  Film,
  Globe,
  Layers,
  Maximize2,
  MessageCircle,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { BRAND_CONFIG } from "@/data/brand";
import type { PortfolioItem } from "@/data/portfolio";
import { PRODUCT_FAMILY_BY_ID, type ProductFamilyId } from "@/data/services";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";
import { trackStudioEvent } from "@/lib/analytics";

interface SpatialConstellationProps {
  items: readonly PortfolioItem[];
  reducedMotion: boolean;
  onScopeStation: (item: PortfolioItem) => void;
}

const FAMILY_ACCENTS: Record<
  ProductFamilyId,
  { readonly glow: string; readonly ring: string; readonly dot: string; readonly text: string }
> = {
  "web-digital-menus": {
    glow: "rgba(56, 189, 248, 0.30)",
    ring: "rgba(56, 189, 248, 0.55)",
    dot: "bg-sky-500",
    text: "text-sky-700",
  },
  "nfc-smart-cards": {
    glow: "rgba(168, 85, 247, 0.28)",
    ring: "rgba(168, 85, 247, 0.52)",
    dot: "bg-violet-500",
    text: "text-violet-700",
  },
  "brand-print-identity": {
    glow: "rgba(245, 158, 11, 0.32)",
    ring: "rgba(217, 119, 6, 0.58)",
    dot: "bg-amber-500",
    text: "text-amber-700",
  },
  "local-growth-listings": {
    glow: "rgba(16, 185, 129, 0.28)",
    ring: "rgba(16, 185, 129, 0.52)",
    dot: "bg-emerald-500",
    text: "text-emerald-700",
  },
  "digital-invites-creatives": {
    glow: "rgba(234, 88, 12, 0.30)",
    ring: "rgba(234, 88, 12, 0.55)",
    dot: "bg-orange-500",
    text: "text-orange-700",
  },
};

function getHostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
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

function buildInquiryHref(item: PortfolioItem): string {
  const station = PRODUCT_FAMILY_BY_ID[item.familyId];
  const msg = `Hi Suryajyoti Digitals, I explored "${item.title}" in your 3D Spatial Constellation and want something similar (${station.title}).`;
  return `${BRAND_CONFIG.whatsappBaseUrl}?text=${encodeURIComponent(msg)}`;
}

/**
 * Spatial Constellation (DevPod Hybrid H4 Orbital Showcase × H2 Spatial Lab)
 *
 * All portfolio items (live websites, 3D logo MP4, Canva Pro video invite, crests,
 * NFC smart card, QR menu, Maps authority) float along a draggable 3D elliptical orbit
 * ring above a Pearl drafting-grid floor, synced with a floating front glass inspector
 * plinth and full-screen Quick-Inspect mode.
 *
 * Built for 60 FPS: pure GPU transform/opacity + feathered radial washes.
 * Zero extra WebGL contexts, zero blur-3xl filters, full prefers-reduced-motion fallback.
 */
export function SpatialConstellation({
  items,
  reducedMotion,
  onScopeStation,
}: SpatialConstellationProps) {
  const { setScrollLocked } = useStudioRuntime();
  const count = items.length;
  const stepDeg = count > 0 ? 360 / count : 360;

  // Continuous orbit angle in degrees (negative brings next item to front angle 0)
  const [angleDeg, setAngleDeg] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoOrbit, setIsAutoOrbit] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [isInView, setIsInView] = useState(false);
  const [docHidden, setDocHidden] = useState(false);
  const [expandedItem, setExpandedItem] = useState<PortfolioItem | null>(null);
  const [radiusX, setRadiusX] = useState(390);
  const [radiusZ, setRadiusZ] = useState(175);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const orbitRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const modalVideoRef = useRef<HTMLVideoElement | null>(null);
  const modalDialogRef = useRef<HTMLDivElement | null>(null);
  const modalCloseBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const expandedItemIdRef = useRef<string | null>(null);
  useEffect(() => {
    expandedItemIdRef.current = expandedItem?.id ?? null;
  }, [expandedItem]);
  const activeIndexRef = useRef(0);
  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startAngle: number;
    moved: boolean;
  }>({ active: false, startX: 0, startAngle: 0, moved: false });

  const safeActive = count > 0 ? ((activeIndex % count) + count) % count : 0;
  const activeItem = items[safeActive] ?? null;

  // Adapt orbit ellipse dimensions cleanly for mobile / tablet / desktop
  useEffect(() => {
    const updateRadii = () => {
      const w = window.innerWidth;
      if (w < 640) {
        setRadiusX(112);
        setRadiusZ(62);
      } else if (w < 1024) {
        setRadiusX(270);
        setRadiusZ(125);
      } else {
        setRadiusX(410);
        setRadiusZ(175);
      }
    };
    updateRadii();
    window.addEventListener("resize", updateRadii, { passive: true });
    return () => window.removeEventListener("resize", updateRadii);
  }, []);

  // Track hidden browser tab so videos and auto-orbit pause in background
  useEffect(() => {
    const handleVisibility = () => setDocHidden(document.hidden);
    handleVisibility();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  // Track section visibility so videos & optional auto-orbit pause offscreen
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => setIsInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.14 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Optional gentle auto-orbit (paused on drag, reduced motion, modal open, hidden tab, or offscreen)
  useEffect(() => {
    if (
      !isAutoOrbit ||
      reducedMotion ||
      isDragging ||
      !isInView ||
      docHidden ||
      expandedItem ||
      count <= 1
    ) {
      return;
    }
    const id = window.setInterval(() => {
      const next = (activeIndexRef.current + 1) % count;
      activeIndexRef.current = next;
      setActiveIndex(next);
      setAngleDeg((a) => a - stepDeg);
    }, 4200);
    return () => window.clearInterval(id);
  }, [count, docHidden, expandedItem, isAutoOrbit, isDragging, isInView, reducedMotion, stepDeg]);

  // Play inline active video only while in view, tab visible, and not paused/expanded
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !activeItem || activeItem.mediaType !== "video") return;
    if (!reducedMotion && isInView && !docHidden && isVideoPlaying && !expandedItem) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [activeItem, docHidden, expandedItem, isInView, isVideoPlaying, reducedMotion]);

  const isLightboxOpen = Boolean(expandedItem);

  // Lightbox lifecycle (scroll lock, focus move/restore, Tab focus trap) keyed on open state only
  useEffect(() => {
    if (!isLightboxOpen) return;
    prevFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setScrollLocked(true);
    const focusTimer = window.setTimeout(() => {
      modalCloseBtnRef.current?.focus();
    }, 20);
    const onTrap = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Tab" || !modalDialogRef.current) return;
      const focusables = Array.from(
        modalDialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), video[controls], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);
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
    };
    window.addEventListener("keydown", onTrap);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onTrap);
      setScrollLocked(false);
      if (prevFocusRef.current && document.contains(prevFocusRef.current)) {
        prevFocusRef.current.focus();
      }
      prevFocusRef.current = null;
    };
  }, [isLightboxOpen, setScrollLocked]);

  // Lightbox Escape & ArrowLeft/ArrowRight navigation (never tears down scroll lock/focus)
  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpandedItem(null);
      } else if (e.key === "ArrowRight" && count > 1) {
        const curIdx = items.findIndex((entry) => entry.id === expandedItemIdRef.current);
        const nextIdx = (curIdx + 1) % count;
        setExpandedItem(items[nextIdx] ?? null);
      } else if (e.key === "ArrowLeft" && count > 1) {
        const curIdx = items.findIndex((entry) => entry.id === expandedItemIdRef.current);
        const prevIdx = (curIdx - 1 + count) % count;
        setExpandedItem(items[prevIdx] ?? null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count, isLightboxOpen, items]);

  // Rotate shortest angular path to bring target index directly to front (0 deg)
  const focusIndex = useCallback(
    (targetIdx: number, track = true) => {
      if (count === 0) return;
      const wrapped = ((targetIdx % count) + count) % count;
      setActiveIndex(wrapped);
      setAngleDeg((curr) => {
        const target = -wrapped * stepDeg;
        let diff = ((target - curr + 540) % 360) - 180;
        if (diff < -180) diff += 360;
        return curr + diff;
      });
      const chosen = items[wrapped];
      if (chosen && track) {
        trackStudioEvent("portfolio_item_view", {
          portfolio_id: chosen.id,
          service_category: chosen.familyId,
        });
      }
      if (chosen?.mediaType === "video") {
        setIsVideoPlaying(!reducedMotion);
      }
    },
    [count, items, reducedMotion, stepDeg],
  );

  const stepBy = useCallback(
    (delta: number) => {
      focusIndex(safeActive + delta);
    },
    [focusIndex, safeActive],
  );

  const handleOrbitPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || count <= 1) return;
    if ((event.target as HTMLElement).closest("button, a")) return;
    dragStateRef.current = {
      active: true,
      startX: event.clientX,
      startAngle: angleDeg,
      moved: false,
    };
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleOrbitPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    const dx = event.clientX - drag.startX;
    if (Math.abs(dx) > 4) drag.moved = true;
    const sensitivity = radiusX < 200 ? 0.52 : 0.34;
    setAngleDeg(drag.startAngle + dx * sensitivity);
  };

  const finishDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    drag.active = false;
    setIsDragging(false);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore if pointer capture already ended
    }
    // Snap cleanly to the nearest orbiting node
    if (count > 0 && drag.moved) {
      const snappedSteps = Math.round(-angleDeg / stepDeg);
      const nearestIdx = ((snappedSteps % count) + count) % count;
      setAngleDeg(-snappedSteps * stepDeg);
      setActiveIndex(nearestIdx);
      const chosen = items[nearestIdx];
      if (chosen) {
        trackStudioEvent("portfolio_item_view", {
          portfolio_id: chosen.id,
          service_category: chosen.familyId,
        });
      }
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (count <= 1) return;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      stepBy(1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      stepBy(-1);
    }
  };

  // Precompute 3D orbital coordinates & depth sorting once per angle update
  const nodes = useMemo(() => {
    return items.map((item, idx) => {
      const thetaDeg = idx * stepDeg + angleDeg;
      const rad = (thetaDeg * Math.PI) / 180;
      const sinT = Math.sin(rad);
      const cosT = Math.cos(rad); // +1 front, -1 back
      const depth = (cosT + 1) / 2; // 0 (back) .. 1 (front)
      const x = sinT * radiusX;
      const z = cosT * radiusZ;
      const y = (1 - cosT) * -22; // gentle elevated amphitheater horizon
      const scale = reducedMotion ? 1 : 0.58 + depth * 0.44;
      const opacity = 0.34 + depth * 0.66;
      const zIndex = Math.round(depth * 100);
      const tiltY = reducedMotion ? 0 : -sinT * 26;
      return { item, idx, x, y, z, scale, opacity, zIndex, tiltY, depth };
    });
  }, [angleDeg, items, radiusX, radiusZ, reducedMotion, stepDeg]);

  if (!activeItem) return null;

  const accent = FAMILY_ACCENTS[activeItem.familyId];
  const station = PRODUCT_FAMILY_BY_ID[activeItem.familyId];
  const hostLabel = activeItem.liveUrl ? getHostLabel(activeItem.liveUrl) : null;
  const counterLabel = `${String(safeActive + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`;

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Interactive 3D spatial portfolio constellation"
      className="relative rounded-[32px] border border-white/75 bg-white/42 p-4 sm:p-6 lg:p-8 shadow-[0_28px_84px_-28px_rgba(17,19,24,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
    >
      {/* Perspective Drafting-Grid Floor Plane */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] opacity-[0.40]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(17,19,24,0.085) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,19,24,0.085) 1px, transparent 1px)",
          backgroundSize: "42px 42px",
          transform: "perspective(660px) rotateX(62deg) scale(1.28)",
          transformOrigin: "bottom center",
          maskImage: "linear-gradient(to top, rgba(0,0,0,0.9), transparent 86%)",
          WebkitMaskImage: "linear-gradient(to top, rgba(0,0,0,0.9), transparent 86%)",
        }}
      />

      {/* Ambient Feathered Discipline Aura (zero blur-3xl overhead) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-12 mx-auto h-72 w-[78%] rounded-full transition-colors duration-500"
        style={{
          background: `radial-gradient(ellipse at center, ${accent.glow} 0%, transparent 68%)`,
        }}
      />

      {/* Top Spatial Console HUD */}
      <div className="relative z-20 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-graphite/10 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/75 bg-white/70 shadow-2xs">
            <Compass
              className={`h-5 w-5 text-solar ${
                isAutoOrbit && !reducedMotion ? "animate-[spin_10s_linear_infinite]" : ""
              }`}
              aria-hidden="true"
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-text">
                3D Portfolio Constellation
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/75 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-graphite">
                <span className={`h-1.5 w-1.5 rounded-full ${accent.dot}`} aria-hidden="true" />
                <span>{station.title}</span>
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-text">
              {reducedMotion
                ? "Click any project below to inspect it on the plinth"
                : "Drag the orbit ring left/right, use arrow keys, or click any floating card"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {count > 1 && !reducedMotion ? (
            <button
              type="button"
              onClick={() => setIsAutoOrbit((v) => !v)}
              aria-pressed={isAutoOrbit}
              className={`soft-pill-btn prismatic-border-hover inline-flex min-h-[40px] items-center gap-1.5 border px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] cursor-pointer ${
                isAutoOrbit
                  ? "border-graphite bg-graphite text-pearl"
                  : "border-white/70 bg-white/65 text-graphite hover:bg-white"
              }`}
            >
              {isAutoOrbit ? (
                <Pause className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
              )}
              <span>{isAutoOrbit ? "Orbiting" : "Auto Orbit"}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => focusIndex(0)}
            aria-label="Reset orbit to first project"
            className="soft-pill-btn prismatic-border-hover inline-flex h-10 w-10 items-center justify-center border border-white/70 bg-white/65 text-graphite hover:bg-white cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="inline-flex items-center gap-1 rounded-full border border-white/70 bg-white/70 p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => stepBy(-1)}
              aria-label="Previous project"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-graphite transition-colors hover:bg-graphite hover:text-pearl cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span
              className="px-2 font-mono text-xs tabular-nums font-semibold text-graphite"
              aria-live="polite"
            >
              {counterLabel}
            </span>
            <button
              type="button"
              onClick={() => stepBy(1)}
              aria-label="Next project"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-graphite transition-colors hover:bg-graphite hover:text-pearl cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* DRAGGABLE 3D ELLIPTICAL ORBIT RING */}
      {!reducedMotion && count > 1 ? (
        <div
          ref={orbitRef}
          onPointerDown={handleOrbitPointerDown}
          onPointerMove={handleOrbitPointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          style={{ perspective: "1300px" }}
          className={`relative z-10 mt-4 h-[230px] sm:h-[260px] w-full flex items-center justify-center select-none touch-pan-y ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
        >
          {/* Elliptical Orbital Guide Rings */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-dashed opacity-45 transition-colors duration-500"
            style={{
              width: `${radiusX * 2.08}px`,
              height: `${radiusZ * 1.18}px`,
              borderColor: accent.ring,
              boxShadow: `0 0 36px ${accent.glow}`,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-white/65 opacity-60"
            style={{
              width: `${radiusX * 1.55}px`,
              height: `${radiusZ * 0.85}px`,
            }}
          />

          {/* Orbiting Specimen Nodes */}
          <div
            className="relative h-full w-full flex items-center justify-center"
            style={{ transformStyle: "preserve-3d" }}
          >
            {nodes.map(({ item, idx, x, y, z, scale, opacity, zIndex, tiltY }) => {
              const isFront = idx === safeActive;
              const isLogo = isLogoItem(item);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => focusIndex(idx)}
                  aria-label={`Orbit to ${item.title}`}
                  aria-pressed={isFront}
                  style={{
                    transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${tiltY.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
                    opacity: Number(opacity.toFixed(2)),
                    zIndex,
                    transition: isDragging
                      ? "none"
                      : "transform 680ms cubic-bezier(0.16, 1, 0.3, 1), opacity 500ms ease, box-shadow 300ms ease",
                  }}
                  className={`group absolute w-[124px] sm:w-[186px] rounded-2xl border p-1.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                    isFront
                      ? "border-solar bg-pearl shadow-[0_22px_48px_-14px_rgba(17,19,24,0.34)] ring-2 ring-solar/35"
                      : "border-white/75 bg-white/85 shadow-[0_12px_28px_-14px_rgba(17,19,24,0.22)] hover:border-graphite/30"
                  }`}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-graphite/6">
                    <Image
                      src={getPreviewThumb(item)}
                      alt={item.title}
                      fill
                      sizes="186px"
                      className={
                        isLogo
                          ? "object-contain bg-white p-2"
                          : "object-cover object-top"
                      }
                    />
                    {item.mediaType === "video" ? (
                      <span className="absolute right-1.5 top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-graphite/85 text-pearl">
                        <Film className="h-2.5 w-2.5 text-solar" aria-hidden="true" />
                      </span>
                    ) : item.liveUrl ? (
                      <span
                        className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5 px-1">
                    <span className={`font-mono text-[9.5px] tabular-nums ${isFront ? "text-solar font-bold" : "text-slate-text"}`}>
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="truncate text-[11px] font-semibold text-graphite">
                      {item.title}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* FRONT FLOATING GLASS INSPECTOR PLINTH (Synced with Orbit Ring) */}
      <div className="relative z-20 mt-4 rounded-[28px] border border-white/85 bg-pearl/94 p-3 sm:p-5 shadow-[0_24px_64px_-22px_rgba(17,19,24,0.22),inset_0_1px_0_rgba(255,255,255,0.95)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-center">
          {/* Preview Window */}
          <div className="lg:col-span-7">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[20px] border border-graphite/10 bg-graphite/5">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeItem.id}
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.97, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, scale: 1.02, y: -8 }}
                  transition={{ duration: reducedMotion ? 0.01 : 0.28, ease: [0.16, 1, 0.3, 1] }}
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
                      sizes="(max-width: 1024px) 95vw, 52vw"
                      className={
                        isLogoItem(activeItem)
                          ? "object-contain bg-white p-8 sm:p-12"
                          : "object-cover object-top"
                      }
                    />
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Floating Top Chips */}
              <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/65 bg-pearl/92 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-graphite shadow-2xs">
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
                      : hostLabel ?? activeItem.category}
                  </span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => setExpandedItem(activeItem)}
                aria-label="Expand full preview"
                className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/65 bg-pearl/92 text-graphite shadow-sm transition-colors hover:bg-graphite hover:text-pearl cursor-pointer"
              >
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Right Telemetry & Actions */}
          <div className="lg:col-span-5 flex flex-col gap-3.5 px-1">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`font-mono text-[11px] font-semibold uppercase tracking-[0.14em] ${accent.text}`}>
                  {activeItem.category}
                </span>
                <span className="font-mono text-[11px] text-slate-text">
                  · Node {String(safeActive + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="mt-1 font-sans text-xl sm:text-2xl font-semibold tracking-tight text-graphite">
                {activeItem.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-text">
                {activeItem.summary}
              </p>
            </div>

            <ul className="space-y-1.5">
              {activeItem.highlights.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-center gap-2 rounded-xl border border-graphite/8 bg-white/80 px-3 py-2 text-xs text-graphite"
                >
                  <Check className="h-3.5 w-3.5 shrink-0 text-solar" aria-hidden="true" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-graphite/10">
              {activeItem.liveUrl ? (
                <a
                  href={activeItem.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-2 bg-graphite px-5 py-2 text-xs sm:text-sm font-semibold text-pearl hover:bg-graphite/95"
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
      </div>

      {/* Reduced-motion / Mobile Quick Index Pills */}
      <div className="relative z-20 mt-4 flex items-center gap-1.5 overflow-x-auto pb-1">
        {items.map((item, idx) => {
          const isSelected = idx === safeActive;
          return (
            <button
              key={`pill-${item.id}`}
              type="button"
              onClick={() => focusIndex(idx)}
              aria-pressed={isSelected}
              className={`shrink-0 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                isSelected
                  ? "border-graphite bg-graphite text-pearl shadow-sm"
                  : "border-white/70 bg-white/65 text-slate-text hover:bg-white hover:text-graphite"
              }`}
            >
              <span className={`font-mono text-[10px] tabular-nums ${isSelected ? "text-solar" : "text-slate-text"}`}>
                {String(idx + 1).padStart(2, "0")}
              </span>
              <span className="max-w-[140px] truncate">{item.title}</span>
              {item.liveUrl ? (
                <Globe className="h-3 w-3 shrink-0 text-emerald-500" aria-hidden="true" />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Full-Screen Spatial Lightbox */}
      <AnimatePresence>
        {expandedItem ? (
          <motion.div
            key="constellation-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={expandedItem.title}
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            onClick={() => setExpandedItem(null)}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-graphite/65 p-4 sm:p-6 backdrop-blur-sm"
          >
            <motion.div
              ref={modalDialogRef}
              initial={reducedMotion ? false : { opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
              transition={reducedMotion ? { duration: 0.01 } : { type: "spring", stiffness: 280, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-white/70 bg-pearl shadow-2xl"
            >
              <button
                ref={modalCloseBtnRef}
                type="button"
                onClick={() => setExpandedItem(null)}
                aria-label="Close expanded preview"
                className="absolute right-3 top-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-pearl/92 text-graphite shadow-md hover:bg-graphite hover:text-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              <div className="relative aspect-[16/10] w-full bg-graphite/8">
                {expandedItem.mediaType === "video" ? (
                  <video
                    key={expandedItem.id}
                    ref={modalVideoRef}
                    poster={expandedItem.poster}
                    controls
                    autoPlay={!reducedMotion}
                    playsInline
                    className="h-full w-full object-contain bg-graphite"
                  >
                    <source src={expandedItem.videoSrc} type="video/mp4" />
                    {expandedItem.fallbackVideoSrc ? (
                      <source src={expandedItem.fallbackVideoSrc} type="video/mp4" />
                    ) : null}
                  </video>
                ) : (
                  <Image
                    src={expandedItem.imageSrc ?? "/media/fulllogo-with-bg.webp"}
                    alt={expandedItem.title}
                    fill
                    sizes="(max-width: 1024px) 95vw, 896px"
                    className={
                      isLogoItem(expandedItem)
                        ? "object-contain bg-white p-10"
                        : "object-contain bg-graphite/5"
                    }
                  />
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
                <div>
                  <h4 className="font-sans text-base sm:text-lg font-semibold text-graphite">
                    {expandedItem.title}
                  </h4>
                  <p className="text-xs text-slate-text">{expandedItem.category}</p>
                </div>
                {expandedItem.liveUrl ? (
                  <a
                    href={expandedItem.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="soft-pill-btn inline-flex min-h-[40px] items-center gap-1.5 bg-graphite px-4 py-2 text-xs font-semibold text-pearl"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                    <span>Open Live Site</span>
                  </a>
                ) : null}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
