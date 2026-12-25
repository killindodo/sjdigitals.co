"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Film,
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
import { SpatialReticle, StudioBorderBeam } from "@/components/branding/StudioVectors";
import { trackStudioEvent } from "@/lib/analytics";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface SpatialConstellationProps {
  items: readonly PortfolioItem[];
  reducedMotion: boolean;
  onScopeStation: (item: PortfolioItem) => void;
}

interface OrbitGeometry {
  cardW: number;
  radiusX: number;
  radiusZ: number;
  liftY: number;
}

const FAMILY_ACCENTS: Record<
  ProductFamilyId,
  { readonly glow: string; readonly ring: string; readonly dot: string; readonly text: string }
> = {
  "web-digital-menus": {
    glow: "rgba(56, 189, 248, 0.28)",
    ring: "rgba(56, 189, 248, 0.52)",
    dot: "bg-sky-500",
    text: "text-sky-700",
  },
  "nfc-smart-cards": {
    glow: "rgba(168, 85, 247, 0.26)",
    ring: "rgba(168, 85, 247, 0.50)",
    dot: "bg-violet-500",
    text: "text-violet-700",
  },
  "brand-print-identity": {
    glow: "rgba(245, 158, 11, 0.30)",
    ring: "rgba(217, 119, 6, 0.55)",
    dot: "bg-amber-500",
    text: "text-amber-700",
  },
  "local-growth-listings": {
    glow: "rgba(16, 185, 129, 0.26)",
    ring: "rgba(16, 185, 129, 0.50)",
    dot: "bg-emerald-500",
    text: "text-emerald-700",
  },
  "digital-invites-creatives": {
    glow: "rgba(234, 88, 12, 0.28)",
    ring: "rgba(234, 88, 12, 0.52)",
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
  const msg = `Hi Suryajyoti Digitals, I explored "${item.title}" in your 3D Spatial Orbit and want something similar (${station.title}).`;
  return `${BRAND_CONFIG.whatsappBaseUrl}?text=${encodeURIComponent(msg)}`;
}

function computeOrbitGeometry(stageWidth: number): OrbitGeometry {
  if (stageWidth < 640) {
    const cardW = 116;
    const radiusX = Math.min(112, Math.max(72, Math.floor((stageWidth - cardW - 16) / 2)));
    return { cardW, radiusX, radiusZ: 54, liftY: 12 };
  }
  if (stageWidth < 1024) {
    return { cardW: 164, radiusX: 255, radiusZ: 118, liftY: 18 };
  }
  return { cardW: 196, radiusX: 375, radiusZ: 165, liftY: 22 };
}

function detectDataSaver(): boolean {
  if (typeof navigator === "undefined") return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return Boolean(conn?.saveData);
}

/**
 * Spatial Constellation — Pinned Revolving-on-Scroll 3D Orbital Showcase
 *
 * Matches the services showroom's ScrollTrigger + Lenis revolving-on-scroll feel
 * using pure CSS 3D preserve-3d with imperative ref transforms (0 React re-renders
 * per scroll pixel, 0 extra WebGL contexts, 0 blur-3xl inside preserve-3d).
 *
 * All frosted glass HUD overlays stay strictly outside preserve-3d layers.
 */
export function SpatialConstellation({
  items,
  reducedMotion,
  onScopeStation,
}: SpatialConstellationProps) {
  const { setScrollLocked, scrollToTarget } = useStudioRuntime();
  const count = items.length;
  const isScrollPinned = !reducedMotion && count > 1;
  const stepDeg = count > 0 ? 360 / count : 360;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoOrbit, setIsAutoOrbit] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [isInView, setIsInView] = useState(false);
  const [docHidden, setDocHidden] = useState(false);
  const [expandedItem, setExpandedItem] = useState<PortfolioItem | null>(null);
  const [saveData] = useState<boolean>(() => detectDataSaver());
  const [geometry, setGeometry] = useState<OrbitGeometry>({
    cardW: 196,
    radiusX: 375,
    radiusZ: 165,
    liftY: 22,
  });

  const trackRef = useRef<HTMLDivElement | null>(null);
  const pinnedRef = useRef<HTMLDivElement | null>(null);
  const pinnedTriggerRef = useRef<ScrollTrigger | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const orbitRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const plinthTiltRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const modalVideoRef = useRef<HTMLVideoElement | null>(null);
  const modalDialogRef = useRef<HTMLDivElement | null>(null);
  const modalCloseBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const expandedItemIdRef = useRef<string | null>(null);

  const floatIndexRef = useRef(0);
  const activeIndexRef = useRef(0);
  const geometryRef = useRef<OrbitGeometry>(geometry);
  const dragStateRef = useRef<{
    active: boolean;
    engaged: boolean;
    startX: number;
    startY: number;
    startFloat: number;
    pointerId: number;
  }>({
    active: false,
    engaged: false,
    startX: 0,
    startY: 0,
    startFloat: 0,
    pointerId: -1,
  });

  useEffect(() => {
    expandedItemIdRef.current = expandedItem?.id ?? null;
  }, [expandedItem]);

  useEffect(() => {
    geometryRef.current = geometry;
  }, [geometry]);

  const safeActive = count > 0 ? ((activeIndex % count) + count) % count : 0;
  const activeItem = items[safeActive] ?? null;

  // Imperative 60fps orbital transform writer — zero React state updates per scroll frame
  const applyOrbitTransforms = useCallback(
    (floatIdx: number) => {
      if (count === 0) return;
      const clamped = Math.max(0, Math.min(Math.max(0, count - 1), floatIdx));
      const angleDeg = -floatIdx * stepDeg;
      const { radiusX, radiusZ, liftY } = geometryRef.current;

      for (let i = 0; i < count; i++) {
        const node = nodeRefs.current[i];
        if (!node) continue;

        const thetaDeg = i * stepDeg + angleDeg;
        const rad = (thetaDeg * Math.PI) / 180;
        const sinT = Math.sin(rad);
        const cosT = Math.cos(rad); // +1 front, -1 back
        const depth = (cosT + 1) / 2;

        const x = sinT * radiusX;
        const z = cosT * radiusZ;
        const y = (1 - cosT) * -liftY;
        const scale = reducedMotion ? 1 : 0.62 + depth * 0.40;
        const tiltY = reducedMotion ? 0 : -sinT * 26;
        const isBack = cosT < -0.25;
        const isNearFront = cosT > 0.96;
        const opacity = isBack ? 0 : 0.28 + Math.pow(depth, 1.35) * 0.72;

        node.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${tiltY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        node.style.opacity = opacity.toFixed(2);
        node.style.zIndex = String(Math.round(depth * 100));
        node.style.pointerEvents = isBack ? "none" : "auto";
        node.tabIndex = isBack ? -1 : 0;

        const caption = node.querySelector<HTMLElement>("[data-orbit-caption]");
        if (caption) {
          caption.style.opacity = isNearFront ? "1" : "0";
        }
      }

      if (progressBarRef.current) {
        const pct = count > 1 ? clamped / (count - 1) : 1;
        progressBarRef.current.style.transform = `scaleX(${Math.max(0, Math.min(1, pct)).toFixed(4)})`;
      }
    },
    [count, reducedMotion, stepDeg],
  );

  // Measure real stage container width (prevents 360px mobile overflow)
  useEffect(() => {
    const target = orbitRef.current ?? stageRef.current;
    if (!target) return;

    const update = (width: number) => {
      if (width <= 0) return;
      const next = computeOrbitGeometry(width);
      geometryRef.current = next;
      setGeometry((prev) =>
        prev.cardW === next.cardW &&
        prev.radiusX === next.radiusX &&
        prev.radiusZ === next.radiusZ &&
        prev.liftY === next.liftY
          ? prev
          : next,
      );
      applyOrbitTransforms(floatIndexRef.current);
    };

    update(target.clientWidth);

    if (typeof ResizeObserver === "undefined") {
      const onResize = () => update(target.clientWidth);
      window.addEventListener("resize", onResize, { passive: true });
      return () => window.removeEventListener("resize", onResize);
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) update(entry.contentRect.width);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [applyOrbitTransforms, isScrollPinned]);

  // Apply initial transforms whenever geometry/items change
  useEffect(() => {
    applyOrbitTransforms(floatIndexRef.current);
  }, [applyOrbitTransforms, geometry]);

  // Pause videos and auto-orbit when tab is hidden
  useEffect(() => {
    const handleVisibility = () => setDocHidden(document.hidden);
    handleVisibility();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  // Track section visibility for video & auto-orbit gating
  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => setIsInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.08 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // GSAP ScrollTrigger Pin — Revolving-on-Scroll (matching ScrollShowcase.tsx)
  useGSAP(
    () => {
      pinnedTriggerRef.current = null;
      if (!isScrollPinned || !pinnedRef.current) {
        floatIndexRef.current = 0;
        activeIndexRef.current = 0;
        applyOrbitTransforms(0);
        return;
      }

      const pinnedEl = pinnedRef.current;
      const mm = gsap.matchMedia();
      const maxIndex = Math.max(1, count - 1);

      const createPinnedOrbit = (scrollLength: string) => {
        const trigger = ScrollTrigger.create({
          id: "portfolio-orbit-pinned",
          trigger: pinnedEl,
          start: "top top",
          end: scrollLength,
          pin: true,
          pinSpacing: true,
          scrub: 0.28,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (dragStateRef.current.engaged) return;
            const p = Math.max(0, Math.min(1, self.progress));
            const nextFloat = p * maxIndex;
            floatIndexRef.current = nextFloat;
            applyOrbitTransforms(nextFloat);

            const nextIdx = Math.min(maxIndex, Math.round(nextFloat));
            if (nextIdx !== activeIndexRef.current) {
              activeIndexRef.current = nextIdx;
              setActiveIndex(nextIdx);
              if (items[nextIdx]?.mediaType === "video") {
                setIsVideoPlaying(!reducedMotion && !saveData);
              }
            }
          },
          onLeave: () => {
            floatIndexRef.current = maxIndex;
            applyOrbitTransforms(maxIndex);
            if (activeIndexRef.current !== maxIndex) {
              activeIndexRef.current = maxIndex;
              setActiveIndex(maxIndex);
            }
          },
          onLeaveBack: () => {
            floatIndexRef.current = 0;
            applyOrbitTransforms(0);
            if (activeIndexRef.current !== 0) {
              activeIndexRef.current = 0;
              setActiveIndex(0);
            }
          },
        });
        pinnedTriggerRef.current = trigger;
      };

      mm.add("(min-width: 768px)", () => {
        const pct = Math.min(400, Math.max(120, (count - 1) * 34));
        createPinnedOrbit(`+=${pct}%`);
      });

      mm.add("(max-width: 767px)", () => {
        const pct = Math.min(260, Math.max(90, (count - 1) * 24));
        createPinnedOrbit(`+=${pct}%`);
      });

      return () => {
        pinnedTriggerRef.current = null;
        mm.revert();
      };
    },
    {
      scope: trackRef,
      dependencies: [isScrollPinned, count, reducedMotion, saveData],
      revertOnUpdate: true,
    },
  );

  // Sync scroll position & orbit ring cleanly when clicking card/ruler/prev/next/keys
  const focusIndex = useCallback(
    (targetIdx: number, track = true) => {
      if (count === 0) return;
      const wrapped = ((targetIdx % count) + count) % count;

      const st = pinnedTriggerRef.current;
      if (st && isScrollPinned && count > 1) {
        const rawY = st.start + (wrapped / (count - 1)) * (st.end - st.start);
        const safeY = Math.min(st.end - 1, Math.max(st.start + 1, rawY));
        scrollToTarget(safeY, { duration: 0.72 });
      } else {
        floatIndexRef.current = wrapped;
        applyOrbitTransforms(wrapped);
      }

      activeIndexRef.current = wrapped;
      setActiveIndex(wrapped);

      const chosen = items[wrapped];
      if (chosen && track) {
        trackStudioEvent("portfolio_item_view", {
          portfolio_id: chosen.id,
          service_category: chosen.familyId,
        });
      }
      if (chosen?.mediaType === "video") {
        setIsVideoPlaying(!reducedMotion && !saveData);
      }
    },
    [applyOrbitTransforms, count, isScrollPinned, items, reducedMotion, saveData, scrollToTarget],
  );

  const stepBy = useCallback(
    (delta: number) => {
      focusIndex(activeIndexRef.current + delta);
    },
    [focusIndex],
  );

  // Optional auto-orbit (drives scroll smoothly via focusIndex so scroll & ring never drift)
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
      focusIndex((activeIndexRef.current + 1) % count, false);
    }, 4200);
    return () => window.clearInterval(id);
  }, [count, docHidden, expandedItem, focusIndex, isAutoOrbit, isDragging, isInView, reducedMotion]);

  // Active-only video playback (respects reduced motion, tab visibility, view, saveData, lightbox)
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !activeItem || activeItem.mediaType !== "video") return;
    if (!reducedMotion && !saveData && isInView && !docHidden && isVideoPlaying && !expandedItem) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [activeItem, docHidden, expandedItem, isInView, isVideoPlaying, reducedMotion, saveData]);

  const isLightboxOpen = Boolean(expandedItem);

  // Lightbox lifecycle (scroll lock, focus trap, focus restore) keyed on open state only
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

  // Lightbox Escape & ArrowLeft/ArrowRight navigation
  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpandedItem(null);
      } else if (e.key === "ArrowRight" && count > 1) {
        const curIdx = items.findIndex((entry) => entry.id === expandedItemIdRef.current);
        setExpandedItem(items[(curIdx + 1) % count] ?? null);
      } else if (e.key === "ArrowLeft" && count > 1) {
        const curIdx = items.findIndex((entry) => entry.id === expandedItemIdRef.current);
        setExpandedItem(items[(curIdx - 1 + count) % count] ?? null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count, isLightboxOpen, items]);

  // Horizontal drag override (touch-pan-y safe: waits until |dx| > |dy| && |dx| > 6px)
  const handleOrbitPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || count <= 1) return;
    if ((event.target as HTMLElement).closest("button, a")) return;
    dragStateRef.current = {
      active: true,
      engaged: false,
      startX: event.clientX,
      startY: event.clientY,
      startFloat: floatIndexRef.current,
      pointerId: event.pointerId,
    };
  };

  const handleOrbitPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    if (!drag.engaged) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
        // Yield cleanly to vertical page scrolling
        drag.active = false;
        return;
      }
      if (Math.abs(dx) <= 6) return;
      drag.engaged = true;
      setIsDragging(true);
      try {
        event.currentTarget.setPointerCapture(drag.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
    }

    const pxPerCard = geometryRef.current.radiusX < 200 ? 68 : 120;
    const nextFloat = Math.max(
      0,
      Math.min(count - 1, drag.startFloat - dx / pxPerCard),
    );
    floatIndexRef.current = nextFloat;
    applyOrbitTransforms(nextFloat);
  };

  const finishDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    const wasEngaged = drag.engaged;
    drag.active = false;
    drag.engaged = false;
    setIsDragging(false);

    if (wasEngaged) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore if capture already released
      }
      const nearest = Math.max(
        0,
        Math.min(count - 1, Math.round(floatIndexRef.current)),
      );
      focusIndex(nearest);
    }
  };

  // Zero-re-render pointer tilt glare on preview plinth (mouse only)
  const handlePlinthPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType !== "mouse" || !plinthTiltRef.current) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    plinthTiltRef.current.style.setProperty("--plinth-rx", `${(-ny * 5).toFixed(2)}deg`);
    plinthTiltRef.current.style.setProperty("--plinth-ry", `${(nx * 6).toFixed(2)}deg`);
    plinthTiltRef.current.style.setProperty("--plinth-mx", `${((nx + 0.5) * 100).toFixed(1)}%`);
    plinthTiltRef.current.style.setProperty("--plinth-my", `${((ny + 0.5) * 100).toFixed(1)}%`);
  };

  const handlePlinthPointerLeave = () => {
    if (!plinthTiltRef.current) return;
    plinthTiltRef.current.style.setProperty("--plinth-rx", "0deg");
    plinthTiltRef.current.style.setProperty("--plinth-ry", "0deg");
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

  if (!activeItem) return null;

  const accent = FAMILY_ACCENTS[activeItem.familyId];
  const station = PRODUCT_FAMILY_BY_ID[activeItem.familyId];
  const hostLabel = activeItem.liveUrl ? getHostLabel(activeItem.liveUrl) : null;
  const counterLabel = `${String(safeActive + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`;

  return (
    <div ref={trackRef} className="relative w-full">
      <div
        ref={pinnedRef}
        className={
          isScrollPinned
            ? "flex h-[100dvh] w-full flex-col justify-center pt-[84px] sm:pt-[96px] pb-2 sm:pb-3"
            : "relative w-full"
        }
      >
        <div
          ref={stageRef}
          tabIndex={0}
          onKeyDown={handleKeyDown}
          aria-label="Scroll-linked 3D spatial portfolio orbit"
          className={`relative flex w-full flex-col rounded-[26px] sm:rounded-[30px] border border-white/75 bg-white/44 p-3 sm:p-4 lg:p-5 shadow-[0_28px_84px_-28px_rgba(17,19,24,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
            isScrollPinned ? "max-h-[calc(100dvh-100px)]" : ""
          }`}
        >
          {/* Perspective Drafting-Grid Floor Plane (zero blur-3xl overhead) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] opacity-[0.42]"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(17,19,24,0.085) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,19,24,0.085) 1px, transparent 1px)",
              backgroundSize: "40px 40px",
              transform: "perspective(660px) rotateX(64deg) scale(1.3)",
              transformOrigin: "bottom center",
              maskImage: "linear-gradient(to top, rgba(0,0,0,0.92), transparent 84%)",
              WebkitMaskImage: "linear-gradient(to top, rgba(0,0,0,0.92), transparent 84%)",
            }}
          />

          {/* Ambient Feathered Discipline Aura */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-10 mx-auto h-64 w-[76%] rounded-full transition-colors duration-500"
            style={{
              background: `radial-gradient(ellipse at center, ${accent.glow} 0%, transparent 68%)`,
            }}
          />

          {/* Top Spatial Console HUD */}
          <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 border-b border-graphite/10 pb-2.5 sm:pb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border border-white/75 bg-white/75 shadow-2xs">
                <Compass
                  className={`h-4 w-4 sm:h-5 sm:w-5 text-solar ${
                    isAutoOrbit && !reducedMotion ? "animate-[spin_10s_linear_infinite]" : ""
                  }`}
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-slate-text">
                    {isScrollPinned ? "Scroll-Linked 3D Orbit" : "Spatial Portfolio Deck"}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/70 bg-white/75 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-graphite">
                    <span className={`h-1.5 w-1.5 rounded-full ${accent.dot}`} aria-hidden="true" />
                    <span className="truncate max-w-[140px] sm:max-w-none">{station.title}</span>
                  </span>
                </div>
                <p className="hidden sm:block mt-0.5 text-[11px] text-slate-text">
                  {reducedMotion
                    ? "Select any project tick below to inspect it on the plinth"
                    : "Scroll down to revolve projects, drag the ring, or click any tick below"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {count > 1 && !reducedMotion ? (
                <button
                  type="button"
                  onClick={() => setIsAutoOrbit((v) => !v)}
                  aria-pressed={isAutoOrbit}
                  className={`soft-pill-btn prismatic-border-hover inline-flex min-h-[38px] items-center gap-1.5 border px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.08em] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                    isAutoOrbit
                      ? "border-graphite bg-graphite text-pearl"
                      : "border-white/70 bg-white/70 text-graphite hover:bg-white"
                  }`}
                >
                  {isAutoOrbit ? (
                    <Pause className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">{isAutoOrbit ? "Orbiting" : "Auto Orbit"}</span>
                </button>
              ) : null}

              {count > 1 ? (
                <button
                  type="button"
                  onClick={() => focusIndex(0)}
                  aria-label="Reset orbit to first project"
                  className="soft-pill-btn prismatic-border-hover inline-flex h-9 w-9 items-center justify-center border border-white/70 bg-white/70 text-graphite hover:bg-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}

              {count > 1 ? (
                <div className="inline-flex items-center gap-0.5 rounded-full border border-white/70 bg-white/75 p-0.5 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => stepBy(-1)}
                    aria-label="Previous project"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-graphite transition-colors hover:bg-graphite hover:text-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span
                    className="px-1.5 font-mono text-[11px] tabular-nums font-semibold text-graphite"
                    aria-live="polite"
                  >
                    {counterLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => stepBy(1)}
                    aria-label="Next project"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-graphite transition-colors hover:bg-graphite hover:text-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          {/* 3D ELLIPTICAL ORBIT RING (zero nested backdrop-blur inside preserve-3d) */}
          {!reducedMotion && count > 1 ? (
            <div
              ref={orbitRef}
              onPointerDown={handleOrbitPointerDown}
              onPointerMove={handleOrbitPointerMove}
              onPointerUp={finishDrag}
              onPointerCancel={finishDrag}
              style={{ perspective: "1300px" }}
              className={`relative z-10 mt-1.5 sm:mt-2 h-[138px] sm:h-[164px] lg:h-[180px] w-full shrink-0 flex items-center justify-center select-none touch-pan-y ${
                isDragging ? "cursor-grabbing" : "cursor-grab"
              }`}
            >
              {/* Calibrated Geometric Vector Reticle (pure SVG, zero blur) */}
              <SpatialReticle className="absolute inset-0 h-full w-full text-graphite opacity-90" />

              {/* Elliptical Orbital Guide Rings */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-dashed opacity-50 transition-colors duration-500"
                style={{
                  width: `${geometry.radiusX * 2.06}px`,
                  height: `${geometry.radiusZ * 1.18}px`,
                  borderColor: accent.ring,
                  boxShadow: `0 0 32px ${accent.glow}`,
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-white/70 opacity-65"
                style={{
                  width: `${geometry.radiusX * 1.54}px`,
                  height: `${geometry.radiusZ * 0.84}px`,
                }}
              />

              {/* Orbiting Specimen Nodes (imperatively transformed at 60fps) */}
              <div
                className="relative h-full w-full flex items-center justify-center"
                style={{ transformStyle: "preserve-3d" }}
              >
                {items.map((item, idx) => {
                  const isFront = idx === safeActive;
                  const isLogo = isLogoItem(item);
                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        nodeRefs.current[idx] = el;
                      }}
                      type="button"
                      onClick={() => focusIndex(idx)}
                      aria-label={`Orbit to ${item.title}`}
                      aria-pressed={isFront}
                      style={{
                        width: `${geometry.cardW}px`,
                        willChange: isDragging ? "transform" : undefined,
                      }}
                      className={`group absolute rounded-2xl border p-1.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                        isFront
                          ? "border-solar bg-pearl shadow-[0_20px_44px_-14px_rgba(17,19,24,0.34)] ring-2 ring-solar/35"
                          : "border-white/80 bg-white/92 shadow-[0_10px_24px_-12px_rgba(17,19,24,0.22)] hover:border-graphite/35"
                      }`}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-graphite/6">
                        <Image
                          src={getPreviewThumb(item)}
                          alt={item.title}
                          fill
                          sizes="196px"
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
                      <div
                        data-orbit-caption="true"
                        style={{ opacity: isFront ? 1 : 0, transition: "opacity 180ms ease" }}
                        className="mt-1 flex items-center gap-1 px-1"
                      >
                        <span
                          className={`font-mono text-[9.5px] tabular-nums ${
                            isFront ? "text-solar font-bold" : "text-slate-text"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="truncate text-[10.5px] font-semibold text-graphite">
                          {item.title}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* FLOATING GLASS INSPECTOR PLINTH (strictly OUTSIDE preserve-3d) */}
          <div className="relative z-20 mt-2 rounded-[22px] sm:rounded-[24px] border border-white/85 bg-white/76 backdrop-blur-xl p-2.5 sm:p-3.5 shadow-[0_22px_56px_-22px_rgba(17,19,24,0.22),inset_0_1px_0_rgba(255,255,255,0.95)]">
            {!reducedMotion ? <StudioBorderBeam size={120} duration={10} borderWidth={1.5} /> : null}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-center">
              {/* Preview Window with zero-re-render pointer tilt glare */}
              <div
                className="lg:col-span-7"
                onPointerMove={handlePlinthPointerMove}
                onPointerLeave={handlePlinthPointerLeave}
                style={{ perspective: "1000px" }}
              >
                <div
                  ref={plinthTiltRef}
                  style={{
                    transform: reducedMotion
                      ? undefined
                      : "rotateX(var(--plinth-rx, 0deg)) rotateY(var(--plinth-ry, 0deg))",
                    transition: "transform 180ms cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                  className="relative aspect-[16/10] max-h-[23dvh] sm:max-h-[30dvh] lg:max-h-[34dvh] w-full overflow-hidden rounded-[16px] border border-graphite/10 bg-graphite/5"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeItem.id}
                      initial={reducedMotion ? false : { opacity: 0, scale: 0.97, y: 6 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={reducedMotion ? undefined : { opacity: 0, scale: 1.02, y: -6 }}
                      transition={{ duration: reducedMotion ? 0.01 : 0.24, ease: [0.16, 1, 0.3, 1] }}
                      className="relative h-full w-full"
                    >
                      {activeItem.mediaType === "video" ? (
                        <>
                          <video
                            key={activeItem.id}
                            ref={videoRef}
                            poster={activeItem.poster}
                            muted={isMuted}
                            loop
                            playsInline
                            preload={saveData ? "none" : "metadata"}
                            className="h-full w-full object-cover"
                          >
                            <source src={activeItem.videoSrc} type="video/mp4" />
                            {activeItem.fallbackVideoSrc ? (
                              <source src={activeItem.fallbackVideoSrc} type="video/mp4" />
                            ) : null}
                          </video>
                          <div className="absolute bottom-2.5 right-2.5 z-20 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setIsVideoPlaying((p) => !p)}
                              aria-label={isVideoPlaying ? "Pause video" : "Play video"}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-graphite/85 px-3 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-pearl shadow-md hover:bg-graphite cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pearl"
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
                              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-graphite/85 text-pearl shadow-md hover:bg-graphite cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pearl"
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
                          sizes="(max-width: 1024px) 94vw, 50vw"
                          className={
                            isLogoItem(activeItem)
                              ? "object-contain bg-white p-6 sm:p-10"
                              : "object-cover object-top"
                          }
                        />
                      )}
                    </motion.div>
                  </AnimatePresence>

                  {/* Feathered Specular Sheen */}
                  {!reducedMotion ? (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-10 opacity-45"
                      style={{
                        background:
                          "radial-gradient(360px circle at var(--plinth-mx, 50%) var(--plinth-my, 30%), rgba(255,255,255,0.28), rgba(56,189,248,0.06) 42%, transparent 70%)",
                      }}
                    />
                  ) : null}

                  <button
                    type="button"
                    onClick={() => setExpandedItem(activeItem)}
                    aria-label="Expand full preview"
                    className="absolute right-2.5 bottom-2.5 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/75 bg-pearl/94 text-graphite shadow-sm transition-colors hover:bg-graphite hover:text-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                  >
                    <Maximize2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Right Telemetry & Actions */}
              <div className="lg:col-span-5 flex flex-col gap-2 sm:gap-2.5 px-0.5">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] ${accent.text}`}>
                      {activeItem.category}
                    </span>
                    {hostLabel ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-graphite/10 bg-white/85 px-2 py-0.5 font-mono text-[10px] text-graphite">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                        <span>{hostLabel}</span>
                      </span>
                    ) : activeItem.mediaType === "video" ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-graphite/10 bg-white/85 px-2 py-0.5 font-mono text-[10px] text-graphite">
                        <Film className="h-2.5 w-2.5 text-solar" aria-hidden="true" />
                        <span>Motion Reel</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-graphite/10 bg-white/85 px-2 py-0.5 font-mono text-[10px] text-graphite">
                        <Layers className="h-2.5 w-2.5 text-solar" aria-hidden="true" />
                        <span>Showcase</span>
                      </span>
                    )}
                    <span className="font-mono text-[10.5px] tabular-nums text-slate-text">
                      · {String(safeActive + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="mt-0.5 font-display text-lg sm:text-xl lg:text-2xl font-semibold tracking-tight text-graphite">
                    {activeItem.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 sm:line-clamp-3 text-xs sm:text-sm leading-relaxed text-slate-text">
                    {activeItem.summary}
                  </p>
                </div>

                <ul className="hidden sm:grid sm:grid-cols-1 gap-1.5">
                  {activeItem.highlights.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-center gap-2 rounded-xl border border-graphite/8 bg-white/85 px-3 py-1.5 text-xs text-graphite"
                    >
                      <Check className="h-3.5 w-3.5 shrink-0 text-solar" aria-hidden="true" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-graphite/10">
                  <button
                    type="button"
                    onClick={() => onScopeStation(activeItem)}
                    className="soft-pill-btn prismatic-border-hover inline-flex min-h-[48px] items-center gap-2 bg-graphite px-5 py-2 text-xs sm:text-sm font-semibold text-pearl hover:bg-graphite/95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                  >
                    <span>Build Similar Project</span>
                    <ArrowRight className="h-4 w-4 text-solar" aria-hidden="true" />
                  </button>

                  {activeItem.liveUrl ? (
                    <a
                      href={activeItem.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="soft-pill-btn prismatic-border-hover inline-flex min-h-[48px] items-center gap-1.5 border border-graphite/15 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-graphite hover:bg-graphite/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                    >
                      <ExternalLink className="h-4 w-4 text-solar" aria-hidden="true" />
                      <span>Open Live Site</span>
                    </a>
                  ) : null}

                  <a
                    href={buildInquiryHref(activeItem)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Message on WhatsApp about ${activeItem.title}`}
                    className="soft-pill-btn prismatic-border-hover inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-1.5 border border-graphite/15 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-graphite hover:bg-graphite/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                  >
                    <MessageCircle className="h-4 w-4 text-solar" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* CALIBRATED RULER SCRUBBER BAR (Scroll-synced progress + jump ticks) */}
          {count > 1 ? (
            <div className="relative z-20 mt-2.5 sm:mt-3 pt-1">
              <div className="relative h-1 w-full overflow-hidden rounded-full bg-graphite/10">
                <div
                  ref={progressBarRef}
                  className="h-full w-full origin-left bg-gradient-to-r from-[#38BDF8] via-[#A855F7] to-[#F59E0B]"
                  style={{ transform: `scaleX(${count > 1 ? safeActive / (count - 1) : 1})` }}
                />
              </div>

              <div
                role="group"
                aria-label="Jump to project"
                className="no-scrollbar mt-1 flex items-center gap-1 overflow-x-auto pb-0.5"
              >
                {items.map((item, idx) => {
                  const isSelected = idx === safeActive;
                  const itemAccent = FAMILY_ACCENTS[item.familyId];
                  return (
                    <button
                      key={`tick-${item.id}`}
                      type="button"
                      onClick={() => focusIndex(idx)}
                      aria-pressed={isSelected}
                      aria-label={`Jump to project ${idx + 1}: ${item.title}`}
                      className={`group shrink-0 inline-flex min-h-[38px] sm:min-h-[40px] flex-1 min-w-[44px] flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                        isSelected
                          ? "border-graphite bg-graphite text-pearl shadow-xs"
                          : "border-white/70 bg-white/60 text-slate-text hover:bg-white hover:text-graphite"
                      }`}
                    >
                      <span className="flex items-center gap-1">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${itemAccent.dot}`}
                          aria-hidden="true"
                        />
                        <span
                          className={`font-mono text-[10.5px] tabular-nums font-semibold ${
                            isSelected ? "text-solar" : "text-slate-text group-hover:text-graphite"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                      </span>
                      <span
                        className={`hidden md:block max-w-[92px] truncate text-[10px] leading-none ${
                          isSelected ? "text-pearl/85" : "text-slate-text"
                        }`}
                      >
                        {item.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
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
              transition={
                reducedMotion
                  ? { duration: 0.01 }
                  : { type: "spring", stiffness: 280, damping: 26 }
              }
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
                    autoPlay={!reducedMotion && !saveData}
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
                    className="soft-pill-btn inline-flex min-h-[40px] items-center gap-1.5 bg-graphite px-4 py-2 text-xs font-semibold text-pearl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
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
