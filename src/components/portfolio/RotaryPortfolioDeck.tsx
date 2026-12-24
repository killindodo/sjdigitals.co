"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Disc3,
  Globe,
  Layers,
  Pause,
  Play,
  Sparkles,
} from "lucide-react";
import type { PortfolioShowcaseItem } from "@/data/portfolio";
import { PRODUCT_FAMILY_BY_ID, type ProductFamilyId } from "@/data/services";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";

export interface RotaryPortfolioDeckProps {
  items: readonly PortfolioShowcaseItem[];
  renderCard: (
    item: PortfolioShowcaseItem,
    options: { isActive: boolean; isCompactFlank?: boolean },
  ) => ReactNode;
  eyebrow?: string;
  heading?: string;
}

const SERVICE_GLOW_COLORS: Record<ProductFamilyId, string> = {
  "web-digital-menus": "rgba(56, 189, 248, 0.28)",
  "nfc-smart-cards": "rgba(168, 85, 247, 0.26)",
  "brand-print-identity": "rgba(245, 158, 11, 0.28)",
  "local-growth-listings": "rgba(52, 168, 83, 0.24)",
  "digital-invites-creatives": "rgba(234, 88, 12, 0.28)",
};

const SERVICE_RING_ACCENTS: Record<ProductFamilyId, string> = {
  "web-digital-menus": "rgba(56, 189, 248, 0.55)",
  "nfc-smart-cards": "rgba(168, 85, 247, 0.55)",
  "brand-print-identity": "rgba(217, 119, 6, 0.58)",
  "local-growth-listings": "rgba(52, 168, 83, 0.55)",
  "digital-invites-creatives": "rgba(234, 88, 12, 0.58)",
};

const DOCK_SHORT_TITLES: Record<string, string> = {
  "indian-central-school-portal": "Indian Central School",
  "shivshakti-seva-foundation": "Shivshakti Portal",
  "chandrawati-enterprises-hub": "Chandrawati Hub",
  "mise-films-studio": "Mise Films Website",
  "engineering-portfolio": "Engineering Portfolio",
  "mise-films-logo": "Mise Films Logo",
  "shivshakti-seva-logo": "Shivshakti Crest",
  "smart-nfc-visiting-card": "Smart NFC & Video Card",
  "royal-whatsapp-wedding-invite": "Royal Wedding Invite",
  "google-business-profile-domination": "Maps Domination",
  "contactless-qr-restaurant-menu": "QR Dining Menu",
};

function wrapIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return ((index % total) + total) % total;
}

/**
 * Computes shortest circular signed offset from `activeIndex` so items smoothly glide
 * continuously across orbital slots (-2 -> -1 -> 0 -> +1 -> +2) without unmounting.
 */
function getCircularOffset(index: number, activeIndex: number, total: number): number {
  if (total <= 1) return 0;
  let diff = index - activeIndex;
  const half = total / 2;
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
}

export function RotaryPortfolioDeck({
  items,
  renderCard,
  eyebrow = "Orbital Client Showcase",
  heading = "Live Client Websites & Brand Work",
}: RotaryPortfolioDeckProps) {
  const { reducedMotion, openServiceInfo } = useStudioRuntime();
  const deckId = useId();

  const [rawIndex, setRawIndex] = useState(0);
  const [isAutoOrbit, setIsAutoOrbit] = useState(true);
  const [isHoveringStage, setIsHoveringStage] = useState(false);
  const [isInView, setIsInView] = useState(false);

  const deckRootRef = useRef<HTMLDivElement | null>(null);
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const swipeStartXRef = useRef<number | null>(null);

  const count = items.length;
  const activeIndex = count > 0 ? wrapIndex(rawIndex, count) : 0;

  const { scrollYProgress } = useScroll({
    target: deckRootRef,
    offset: ["start end", "center center"],
  });
  const deckScale = useTransform(scrollYProgress, [0, 1], [0.96, 1]);
  const deckY = useTransform(scrollYProgress, [0, 1], [24, 0]);

  useEffect(() => {
    const el = deckRootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const rotateBy = useCallback(
    (delta: number) => {
      if (count <= 1 || delta === 0) return;
      setRawIndex((prev) => wrapIndex(prev + delta, count));
    },
    [count],
  );

  const jumpToIndex = useCallback(
    (targetIdx: number) => {
      if (count <= 1 || targetIdx === activeIndex) return;
      setRawIndex(wrapIndex(targetIdx, count));
    },
    [activeIndex, count],
  );

  useEffect(() => {
    if (
      reducedMotion ||
      !isAutoOrbit ||
      !isInView ||
      isHoveringStage ||
      count <= 1
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      setRawIndex((prev) => wrapIndex(prev + 1, count));
    }, 5200);
    return () => window.clearInterval(timer);
  }, [count, isAutoOrbit, isHoveringStage, isInView, reducedMotion]);

  const activeItem = items[activeIndex];

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      rotateBy(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      rotateBy(1);
    }
  };

  const handleArenaPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType !== "mouse" || !arenaRef.current) return;
    const rect = arenaRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = ((event.clientX - rect.left) / rect.width) * 100;
    const py = ((event.clientY - rect.top) / rect.height) * 100;
    const rx = ((py - 50) / 50) * -2.6;
    const ry = ((px - 50) / 50) * 3.0;
    arenaRef.current.style.setProperty("--rotary-mx", `${px.toFixed(1)}%`);
    arenaRef.current.style.setProperty("--rotary-my", `${py.toFixed(1)}%`);
    arenaRef.current.style.setProperty("--rotary-rx", `${rx.toFixed(2)}deg`);
    arenaRef.current.style.setProperty("--rotary-ry", `${ry.toFixed(2)}deg`);
  };

  const handleArenaPointerLeave = () => {
    if (!arenaRef.current) return;
    arenaRef.current.style.setProperty("--rotary-mx", "50%");
    arenaRef.current.style.setProperty("--rotary-my", "42%");
    arenaRef.current.style.setProperty("--rotary-rx", "0deg");
    arenaRef.current.style.setProperty("--rotary-ry", "0deg");
  };

  const handlePointerDownSwipe = (event: PointerEvent<HTMLDivElement>) => {
    swipeStartXRef.current = event.clientX;
  };

  const handlePointerUpSwipe = (event: PointerEvent<HTMLDivElement>) => {
    const startX = swipeStartXRef.current;
    swipeStartXRef.current = null;
    if (startX === null || count <= 1) return;
    const delta = event.clientX - startX;
    if (Math.abs(delta) > 48) {
      rotateBy(delta < 0 ? 1 : -1);
    }
  };

  // Precompute clean 5-slot curved orbital arc (-2, -1, 0, +1, +2) for richer spatial depth
  const orbitalSlots = useMemo(() => {
    const maxVisibleRadius = count >= 5 ? 2 : count >= 3 ? 1 : 0;
    return items
      .map((item, idx) => {
        const offset = getCircularOffset(idx, activeIndex, count);
        return { item, idx, offset };
      })
      .filter(
        ({ offset }) =>
          offset === 0 ||
          (Math.abs(offset) <= maxVisibleRadius &&
            (count !== 2 || offset === 1)),
      );
  }, [activeIndex, count, items]);

  if (!activeItem) return null;

  const activeStation = PRODUCT_FAMILY_BY_ID[activeItem.familyId];
  const glowColor =
    SERVICE_GLOW_COLORS[activeItem.familyId] ?? "rgba(245, 158, 11, 0.25)";
  const ringAccent =
    SERVICE_RING_ACCENTS[activeItem.familyId] ?? "rgba(217, 119, 6, 0.55)";
  const counterLabel = `${String(activeIndex + 1).padStart(2, "0")} / ${String(
    count,
  ).padStart(2, "0")}`;

  return (
    <motion.div
      ref={deckRootRef}
      style={reducedMotion ? undefined : { scale: deckScale, y: deckY }}
      onPointerEnter={() => setIsHoveringStage(true)}
      onPointerLeave={() => {
        setIsHoveringStage(false);
        handleArenaPointerLeave();
      }}
      onFocusCapture={() => setIsHoveringStage(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsHoveringStage(false);
        }
      }}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label={heading}
      className="glass-surface relative rounded-3xl p-4 sm:p-6 lg:p-7 shadow-[0_28px_72px_rgba(17,19,24,0.14)] overflow-hidden"
    >
      {/* Dynamic Showroom Aura Wash (feathered radial gradient — zero blur-3xl GPU overhead) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[90%] -translate-x-1/2 rounded-full opacity-80 transition-colors duration-500"
        style={{
          background: `radial-gradient(ellipse at center, ${glowColor} 0%, transparent 70%)`,
        }}
      />

      {/* Top Rotary Showroom Telemetry & Controls */}
      <div className="relative z-20 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-white/50 pb-4 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/65 bg-white/50 backdrop-blur-md shadow-2xs">
            <Disc3
              className={`h-5 w-5 text-solar ${
                reducedMotion
                  ? ""
                  : isAutoOrbit && !isHoveringStage
                    ? "animate-[spin_9s_linear_infinite]"
                    : "animate-[spin_18s_linear_infinite]"
              }`}
              aria-hidden="true"
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-text">
                {eyebrow}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/65 bg-white/55 backdrop-blur-md px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-graphite">
                {activeItem.mediaType === "web" ? (
                  <Globe className="h-2.5 w-2.5 text-solar" aria-hidden="true" />
                ) : (
                  <Layers className="h-2.5 w-2.5 text-solar" aria-hidden="true" />
                )}
                <span>{activeStation.title}</span>
              </span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={activeItem.id}
                initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: reducedMotion ? 0 : 0.22 }}
                className="mt-0.5 truncate text-sm sm:text-base font-bold text-graphite"
              >
                {activeItem.title}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {count > 1 && !reducedMotion ? (
            <button
              type="button"
              onClick={() => setIsAutoOrbit((prev) => !prev)}
              aria-pressed={isAutoOrbit}
              aria-label={isAutoOrbit ? "Pause auto-orbit carousel" : "Resume auto-orbit carousel"}
              className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-1.5 border border-white/60 bg-white/45 backdrop-blur-md px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.1em] text-graphite shadow-2xs hover:bg-white/75 cursor-pointer"
            >
              {isAutoOrbit ? (
                <Pause className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
              )}
              <span>{isAutoOrbit ? "Orbiting" : "Paused"}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => openServiceInfo(activeItem.familyId)}
            className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-1.5 border border-white/65 bg-white/55 backdrop-blur-md px-4 py-2 text-xs font-semibold text-graphite shadow-2xs hover:bg-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
          >
            <Sparkles className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
            <span>Explore Samples</span>
          </button>

          {count > 1 ? (
            <div className="inline-flex items-center gap-1 rounded-full border border-white/65 bg-white/55 backdrop-blur-md p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => rotateBy(-1)}
                aria-label="Previous client work"
                className="soft-pill-btn inline-flex h-10 w-10 items-center justify-center text-graphite hover:bg-graphite hover:text-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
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
                onClick={() => rotateBy(1)}
                aria-label="Next client work"
                className="soft-pill-btn inline-flex h-10 w-10 items-center justify-center text-graphite hover:bg-graphite hover:text-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Continuous 3D Orbital Coverflow Arena (stable keys preserve smooth orbital sliding!) */}
      <div
        ref={arenaRef}
        className="relative py-4 sm:py-6 overflow-hidden select-none"
        style={{ perspective: "1500px" }}
        onPointerMove={handleArenaPointerMove}
        onPointerLeave={handleArenaPointerLeave}
        onPointerDown={handlePointerDownSwipe}
        onPointerUp={handlePointerUpSwipe}
        onPointerCancel={() => {
          swipeStartXRef.current = null;
        }}
      >
        {/* Showroom Orbital Turntable Arc & Horizon Ring */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[6%] bottom-1 h-28 rounded-[50%] border border-white/65 opacity-85"
          style={{
            background: `radial-gradient(ellipse at center, ${glowColor} 0%, rgba(255,255,255,0.45) 45%, transparent 72%)`,
            boxShadow: `0 0 42px ${glowColor}, inset 0 1px 0 rgba(255,255,255,0.7)`,
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[22%] bottom-8 h-14 rounded-[50%] border border-dashed opacity-25"
          style={{ borderColor: ringAccent }}
        />

        {/* Responsive orbital stage prevents vertical clipping & flex collision on mobile */}
        <div
          className="relative grid place-items-center min-h-[640px] md:flex md:h-[660px] w-full md:items-center md:justify-center"
          style={{ transformStyle: "preserve-3d" }}
        >
          <AnimatePresence initial={false}>
            {orbitalSlots.map(({ item, idx, offset }) => {
              const absOffset = Math.abs(offset);
              const isCenter = offset === 0;
              const isOuter = absOffset === 2;
              const xOffsetPx = isCenter ? 0 : offset * (isOuter ? 295 : 375);
              const yOffsetPx = isCenter ? 0 : isOuter ? 26 : 10;
              const targetScale = isCenter ? 1 : isOuter ? 0.56 : 0.76;
              const targetRotateY = isCenter ? 0 : offset * (isOuter ? -16 : -22);
              const targetOpacity = isCenter ? 1 : isOuter ? 0.55 : 0.86;
              const targetZ = isCenter ? 30 : isOuter ? 10 : 20;

              return (
                <motion.div
                  key={item.id}
                  initial={
                    reducedMotion
                      ? false
                      : {
                          opacity: 0,
                          x: xOffsetPx + (offset >= 0 ? 110 : -110),
                          y: yOffsetPx,
                          scale: targetScale * 0.86,
                          rotateY: targetRotateY,
                        }
                  }
                  animate={{
                    opacity: targetOpacity,
                    x: xOffsetPx,
                    y: yOffsetPx,
                    scale: targetScale,
                    rotateY: reducedMotion ? 0 : targetRotateY,
                  }}
                  exit={
                    reducedMotion
                      ? undefined
                      : {
                          opacity: 0,
                          scale: 0.6,
                        }
                  }
                  transition={
                    reducedMotion
                      ? { duration: 0.01 }
                      : {
                          type: "spring",
                          stiffness: 220,
                          damping: 26,
                          mass: 0.9,
                        }
                  }
                  style={{
                    zIndex: targetZ,
                    transformStyle: "preserve-3d",
                  }}
                  className={`max-md:col-start-1 max-md:row-start-1 md:absolute md:top-1/2 md:-translate-y-1/2 w-[calc(100%-0.5rem)] max-w-[530px] sm:max-w-[545px] ${
                    isCenter
                      ? "pointer-events-auto"
                      : isOuter
                        ? "hidden xl:block pointer-events-auto"
                        : "hidden md:block pointer-events-auto"
                  }`}
                >
                  {/* Ambient radial aura halo strictly behind centered card (zero blur-xl GPU overhead) */}
                  {isCenter ? (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-4 rounded-[32px] transition-colors duration-500"
                      style={{
                        background: `radial-gradient(360px circle at var(--rotary-mx, 50%) var(--rotary-my, 42%), ${glowColor}, transparent 72%)`,
                      }}
                    />
                  ) : null}

                  <div
                    style={
                      isCenter && !reducedMotion
                        ? {
                            transform:
                              "perspective(1100px) rotateX(var(--rotary-rx, 0deg)) rotateY(var(--rotary-ry, 0deg))",
                          }
                        : undefined
                    }
                    className={`relative rounded-2xl overflow-hidden transition-[box-shadow,transform] duration-200 ease-out ${
                      isCenter
                        ? "bg-pearl ring-1 ring-white/95 shadow-[0_28px_68px_rgba(17,19,24,0.22)]"
                        : "bg-pearl/95 ring-1 ring-graphite/10 shadow-[0_18px_40px_rgba(17,19,24,0.12)]"
                    }`}
                  >
                    {renderCard(item, {
                      isActive: isCenter,
                      isCompactFlank: !isCenter,
                    })}

                    {/* Clean clickable shield on flanking cards so clicking rotates smoothly to spotlight */}
                    {!isCenter ? (
                      <button
                        type="button"
                        onClick={() => jumpToIndex(idx)}
                        aria-label={`Focus ${item.title} in spotlight`}
                        className="absolute inset-0 z-20 cursor-pointer bg-gradient-to-t from-pearl/18 via-transparent to-transparent transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                      />
                    ) : null}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      {/* Hardware Orbital Scrubber Dial */}
      {count > 1 ? (
        <div className="relative z-20 mt-2 flex items-center gap-3 px-2 sm:px-6">
          <span className="font-mono text-[11px] tabular-nums text-slate-text shrink-0">
            01
          </span>
          <input
            type="range"
            min={0}
            max={count - 1}
            step={1}
            value={activeIndex}
            aria-label="Scrub orbital portfolio stage"
            onChange={(e) => jumpToIndex(Number(e.target.value))}
            className="w-full h-1.5 rounded-full appearance-none bg-graphite/12 accent-solar cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-graphite"
          />
          <span className="font-mono text-[11px] tabular-nums text-slate-text shrink-0">
            {String(count).padStart(2, "0")}
          </span>
        </div>
      ) : null}

      {/* Bottom Frosted Dock with Clean Non-Truncated Titles & Spring Active Pill */}
      {count > 1 ? (
        <div className="relative z-20 mt-4 pt-4 border-t border-graphite/10 flex flex-wrap items-center justify-center gap-2">
          {items.map((item, idx) => {
            const isSelected = idx === activeIndex;
            const dockLabel = DOCK_SHORT_TITLES[item.id] ?? item.title;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpToIndex(idx)}
                aria-pressed={isSelected}
                className={`relative soft-pill-btn prismatic-border-hover inline-flex min-h-[40px] items-center gap-1.5 border px-3.5 py-1.5 text-xs font-medium cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                  isSelected
                    ? "border-transparent text-pearl"
                    : "border-white/60 bg-white/48 backdrop-blur-md text-slate-text hover:text-graphite hover:bg-white/75"
                }`}
              >
                {isSelected ? (
                  <motion.span
                    layoutId={`rotary-dock-pill-${deckId}`}
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 360, damping: 30 }
                    }
                    className="absolute inset-0 rounded-full bg-graphite shadow-md"
                    aria-hidden="true"
                  />
                ) : null}
                <span
                  className={`relative z-10 font-mono text-[10px] tabular-nums ${
                    isSelected ? "text-solar" : "text-slate-text/80"
                  }`}
                >
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="relative z-10">{dockLabel}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </motion.div>
  );
}
