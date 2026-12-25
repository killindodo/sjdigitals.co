"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
} from "lucide-react";
import type { ProductFamilyId } from "@/data/services";
import type { ShowcaseChapterSpec } from "@/lib/studioChapters";

export interface SpecHudProps {
  chapters: readonly ShowcaseChapterSpec[];
  activeIndex: number;
  direction?: number;
  reducedMotion: boolean;
  onSelectChapter: (chapterIndex: number) => void;
  onExploreService: (familyId: ProductFamilyId) => void;
  onAddToEstimate: (familyId: ProductFamilyId) => void;
}

const SPATIAL_VARIANTS = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir * 24,
    y: 6,
    scale: 0.985,
  }),
  center: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -24,
    y: -4,
    scale: 0.985,
  }),
};

const DIALOG_SPRING = {
  type: "spring" as const,
  stiffness: 260,
  damping: 30,
  mass: 0.85,
};

export function SpecHud({
  chapters,
  activeIndex,
  direction,
  reducedMotion,
  onSelectChapter,
  onExploreService,
  onAddToEstimate,
}: SpecHudProps) {
  const safeIndex = Math.max(0, Math.min(chapters.length - 1, activeIndex));
  const activeChapter = chapters[safeIndex] ?? chapters[0];
  const total = chapters.length;

  const [clickDir, setClickDir] = useState(1);
  const [contentHeight, setContentHeight] = useState<number | "auto">("auto");
  const dir = direction ?? clickDir;

  const plateRef = useRef<HTMLElement | null>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);

  // Measure active chapter height smoothly so the outer glass box stretches frame-by-frame
  useEffect(() => {
    const el = measureRef.current;
    if (!el) return;

    const updateHeight = () => {
      const next = Math.ceil(el.getBoundingClientRect().height);
      if (next > 0) {
        setContentHeight((prev) => (prev === next ? prev : next));
      }
    };

    updateHeight();

    if (typeof ResizeObserver === "undefined") {
      const onResize = () => updateHeight();
      window.addEventListener("resize", onResize, { passive: true });
      return () => window.removeEventListener("resize", onResize);
    }

    const observer = new ResizeObserver(() => updateHeight());
    observer.observe(el);
    return () => observer.disconnect();
  }, [activeChapter.key]);

  const selectWithDirection = (targetIndex: number) => {
    const forward = (targetIndex - safeIndex + total) % total;
    const backward = (safeIndex - targetIndex + total) % total;
    setClickDir(forward <= backward ? 1 : -1);
    onSelectChapter(targetIndex);
  };

  const handlePrev = () => {
    const prevIndex = (safeIndex - 1 + total) % total;
    setClickDir(-1);
    onSelectChapter(prevIndex);
  };

  const handleNext = () => {
    const nextIndex = (safeIndex + 1) % total;
    setClickDir(1);
    onSelectChapter(nextIndex);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      handlePrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      handleNext();
    }
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (reducedMotion || event.pointerType !== "mouse" || !plateRef.current) return;
    const rect = plateRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = ((event.clientX - rect.left) / rect.width) * 100;
    const py = ((event.clientY - rect.top) / rect.height) * 100;
    const rx = ((py - 50) / 50) * -2.2;
    const ry = ((px - 50) / 50) * 2.4;
    plateRef.current.style.setProperty("--hud-mx", `${px.toFixed(1)}%`);
    plateRef.current.style.setProperty("--hud-my", `${py.toFixed(1)}%`);
    plateRef.current.style.setProperty("--hud-rx", `${rx.toFixed(2)}deg`);
    plateRef.current.style.setProperty("--hud-ry", `${ry.toFixed(2)}deg`);
  };

  const handlePointerLeave = () => {
    if (!plateRef.current) return;
    plateRef.current.style.setProperty("--hud-mx", "50%");
    plateRef.current.style.setProperty("--hud-my", "35%");
    plateRef.current.style.setProperty("--hud-rx", "0deg");
    plateRef.current.style.setProperty("--hud-ry", "0deg");
  };

  return (
    <div
      onKeyDown={handleKeyDown}
      className="w-full max-w-[780px] mx-auto flex flex-col gap-3 sm:gap-4"
      style={{ perspective: "1100px" }}
    >
      {/* 2D Showroom Carousel Preview when prefers-reduced-motion: reduce is active */}
      {reducedMotion ? (
        <div className="glass-surface rounded-2xl p-4 sm:p-6 shadow-md">
          <div className="relative mx-auto flex h-56 sm:h-72 w-full items-center justify-center overflow-hidden rounded-xl border border-white/55 bg-white/40 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeChapter.previewImage}
              alt={activeChapter.previewAlt}
              className="max-h-full max-w-full rounded-lg object-contain shadow-sm"
            />
            <span className="absolute top-3 left-3 rounded-full border border-white/60 bg-white/75 px-2.5 py-1 font-mono tabular-nums text-[11px] uppercase tracking-[0.14em] text-graphite">
              {activeChapter.counterLabel}
            </span>
          </div>
        </div>
      ) : null}

      {/* Centered Spatial Showroom Spec Plate (Blurred Liquid Glass + 3D Typography) */}
      <article
        ref={plateRef}
        id={`showcase-chapter-${activeChapter.key}`}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-label={`Showroom service ${activeChapter.counterLabel}: ${activeChapter.title}`}
        style={
          reducedMotion
            ? undefined
            : {
                transform:
                  "perspective(1100px) rotateX(var(--hud-rx, 0deg)) rotateY(var(--hud-ry, 0deg))",
              }
        }
        className="glass-surface prismatic-border-hover relative overflow-hidden rounded-3xl p-3.5 sm:p-5.5 shadow-[0_24px_64px_rgba(17,19,24,0.14)] transition-transform duration-200 ease-out"
      >
        {/* Subtle Pointer-Following Specular Highlight across Blurred Card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-75"
          style={{
            background:
              "radial-gradient(360px circle at var(--hud-mx, 50%) var(--hud-my, 35%), rgba(255,255,255,0.45), rgba(245,158,11,0.08) 45%, transparent 72%)",
          }}
        />

        {/* Frame-by-frame dialog-box height stretch morph (zero flicker, crisp border-radius) */}
        <motion.div
          animate={
            reducedMotion || contentHeight === "auto"
              ? { height: "auto" }
              : { height: contentHeight }
          }
          transition={reducedMotion ? { duration: 0 } : DIALOG_SPRING}
          className="relative z-10 overflow-hidden will-change-[height]"
        >
          <div ref={measureRef} className="relative min-h-[116px]">
            <AnimatePresence mode="popLayout" initial={false} custom={dir}>
              <motion.div
                key={activeChapter.key}
                custom={dir}
                variants={reducedMotion ? undefined : SPATIAL_VARIANTS}
                initial={reducedMotion ? false : "enter"}
                animate="center"
                exit={reducedMotion ? undefined : "exit"}
                transition={{
                  duration: reducedMotion ? 0 : 0.36,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
              {/* Top Micro-Bar: Counter + Eyebrow + Starting INR Price + Turnaround */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex shrink-0 items-center rounded-full border border-solar/35 bg-solar/15 px-2.5 py-0.5 font-mono tabular-nums text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-900">
                    {activeChapter.counterLabel}
                  </span>
                  <span className="hidden sm:inline truncate font-mono text-[11px] uppercase tracking-[0.16em] text-slate-text">
                    {activeChapter.eyebrow}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="hidden sm:inline-flex items-center gap-1 font-mono tabular-nums text-[11px] text-slate-text">
                    <Clock className="h-3 w-3 text-solar" aria-hidden="true" />
                    <span>{activeChapter.turnaround}</span>
                  </span>
                  <span className="inline-flex items-center rounded-full border border-amber-700/25 bg-amber-500/12 px-3 py-0.5 font-mono tabular-nums text-xs sm:text-[13px] font-semibold text-amber-800">
                    {activeChapter.startingPriceLabel}
                  </span>
                </div>
              </div>

              {/* Active Showroom Service Title with Spatial Tracking Reveal */}
              <motion.h2
                initial={
                  reducedMotion
                    ? false
                    : { opacity: 0, letterSpacing: "0.02em", y: 6 }
                }
                animate={{ opacity: 1, letterSpacing: "-0.025em", y: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.38, ease: [0.16, 1, 0.3, 1] }}
                className="mt-2 font-display font-semibold text-[clamp(1.2rem,2.8vw,2.3rem)] leading-[1.08] text-balance text-graphite"
              >
                {activeChapter.title}
              </motion.h2>

              {/* Concise Summary */}
              <motion.p
                initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.35, delay: reducedMotion ? 0 : 0.04 }}
                className="mt-1.5 font-sans text-xs sm:text-[15px] leading-snug text-slate-text line-clamp-2"
              >
                {activeChapter.summary}
              </motion.p>

              {/* Staggered Kinetic Deliverable Pills */}
              <ul
                className="mt-2.5 sm:mt-3.5 flex flex-wrap gap-1.5 sm:gap-2"
                aria-label={`${activeChapter.title} deliverables`}
              >
                {activeChapter.deliverables.map((item, idx) => (
                  <motion.li
                    key={item.label}
                    initial={reducedMotion ? false : { opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      duration: reducedMotion ? 0 : 0.28,
                      delay: reducedMotion ? 0 : 0.05 + idx * 0.05,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={`${
                      idx === 2 ? "hidden sm:inline-flex" : "inline-flex"
                    } items-center gap-1.5 rounded-full border border-white/65 bg-white/46 backdrop-blur-md px-3 py-1 shadow-2xs`}
                  >
                    <span className="font-sans text-[11px] sm:text-xs font-medium text-graphite">
                      {item.label}
                    </span>
                    <span className="font-mono tabular-nums text-[10px] sm:text-[11px] font-semibold text-amber-800 whitespace-nowrap">
                      {item.priceTag}
                    </span>
                  </motion.li>
                ))}
              </ul>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Unified Showroom Controls (< 5 Dots >) + Soft Gradient-Outline Pill CTAs */}
        <div className="relative z-10 mt-3 sm:mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-t border-white/50 pt-2.5 sm:pt-3.5">
          {/* Circular Previous / Next Arrows + 5 Clickable Dots */}
          <div
            className="flex items-center justify-center sm:justify-start gap-1 sm:gap-1.5 shrink-0"
            role="group"
            aria-label="Showroom turntable controls"
          >
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous service"
              className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-white/65 bg-white/50 backdrop-blur-md text-graphite shadow-2xs hover:bg-graphite hover:text-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-0.5 sm:gap-1" role="group" aria-label="Showroom pedestals">
              {chapters.map((chapter) => {
                const isActive = chapter.index === safeIndex;
                return (
                  <button
                    key={chapter.key}
                    type="button"
                    aria-current={isActive ? "step" : undefined}
                    aria-label={`Jump to service ${chapter.index + 1} of ${total}: ${chapter.title}`}
                    onClick={() => selectWithDirection(chapter.index)}
                    className="inline-flex min-h-[44px] min-w-[34px] items-center justify-center rounded-full px-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-graphite"
                  >
                    <span
                      className={`block h-1.5 sm:h-2 rounded-full transition-all duration-300 ${
                        isActive
                          ? "w-5 sm:w-7 bg-solar shadow-2xs"
                          : "w-2 bg-graphite/25 hover:bg-graphite/50"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next service"
              className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-white/65 bg-white/50 backdrop-blur-md text-graphite shadow-2xs hover:bg-graphite hover:text-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Direct Explore Samples + Configurator Pre-Selection Soft Pill CTAs */}
          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onExploreService(activeChapter.familyId)}
              data-cursor-label="SAMPLES"
              aria-label={`Explore samples and details for ${activeChapter.title}`}
              className="soft-pill-btn prismatic-border-hover flex-1 sm:flex-initial inline-flex min-h-[48px] sm:min-h-[44px] shrink-0 items-center justify-center gap-1.5 border border-white/65 bg-white/55 backdrop-blur-md px-3.5 sm:px-4 py-2 font-sans text-xs sm:text-sm font-semibold text-graphite shadow-2xs hover:bg-white/80 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-solar" aria-hidden="true" />
              <span className="sm:hidden">Samples</span>
              <span className="hidden sm:inline">Explore Samples</span>
            </button>

            <button
              type="button"
              onClick={() => onAddToEstimate(activeChapter.familyId)}
              data-cursor-label="SELECT"
              aria-label={`Add to My Estimate: ${activeChapter.title}`}
              className="soft-pill-btn prismatic-border-hover flex-1 sm:flex-initial inline-flex min-h-[48px] sm:min-h-[44px] shrink-0 items-center justify-center gap-1.5 sm:gap-2 bg-graphite px-3.5 sm:px-5 py-2 sm:py-2.5 font-sans text-xs sm:text-sm font-semibold text-pearl shadow-xs hover:bg-graphite/95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              <span className="sm:hidden">Select</span>
              <span className="hidden sm:inline">Add to My Estimate</span>
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-solar" aria-hidden="true" />
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
