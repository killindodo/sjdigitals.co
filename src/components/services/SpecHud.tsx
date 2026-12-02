"use client";

import type { KeyboardEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import type { ProductFamilyId } from "@/data/services";
import type { ShowcaseChapterSpec } from "@/lib/studioChapters";

export interface SpecHudProps {
  chapters: readonly ShowcaseChapterSpec[];
  activeIndex: number;
  reducedMotion: boolean;
  onSelectChapter: (chapterIndex: number) => void;
  onAddToEstimate: (familyId: ProductFamilyId) => void;
}

export function SpecHud({
  chapters,
  activeIndex,
  reducedMotion,
  onSelectChapter,
  onAddToEstimate,
}: SpecHudProps) {
  const safeIndex = Math.max(0, Math.min(chapters.length - 1, activeIndex));
  const activeChapter = chapters[safeIndex] ?? chapters[0];
  const total = chapters.length;

  const handlePrev = () => {
    const prevIndex = (safeIndex - 1 + total) % total;
    onSelectChapter(prevIndex);
  };

  const handleNext = () => {
    const nextIndex = (safeIndex + 1) % total;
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

  return (
    <div
      onKeyDown={handleKeyDown}
      className="w-full max-w-[760px] mx-auto flex flex-col gap-3 sm:gap-4"
    >
      {/* 2D Showroom Carousel Preview when prefers-reduced-motion: reduce is active */}
      {reducedMotion ? (
        <div className="glass-surface rounded-2xl border border-graphite/12 p-4 sm:p-6 shadow-md">
          <div className="relative mx-auto flex h-56 sm:h-72 w-full items-center justify-center overflow-hidden rounded-xl border border-graphite/10 bg-pearl/90 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeChapter.previewImage}
              alt={activeChapter.previewAlt}
              className="max-h-full max-w-full rounded-lg object-contain shadow-sm"
            />
            <span className="absolute top-3 left-3 rounded-full border border-graphite/12 bg-white/90 px-2.5 py-1 font-mono tabular-nums text-[11px] uppercase tracking-[0.14em] text-graphite">
              {activeChapter.counterLabel}
            </span>
          </div>
        </div>
      ) : null}

      {/* Centered Car-Showroom Spec Plate */}
      <article
        id={`showcase-chapter-${activeChapter.key}`}
        aria-label={`Showroom service ${activeChapter.counterLabel}: ${activeChapter.title}`}
        className="glass-surface rounded-2xl border border-graphite/12 p-3 sm:p-5 shadow-xl backdrop-blur-xl"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeChapter.key}
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Top Micro-Bar: Counter + Eyebrow + Starting INR Price + Turnaround */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex shrink-0 items-center rounded-md border border-solar/30 bg-solar/10 px-2 py-0.5 font-mono tabular-nums text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-800">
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
                <span className="inline-flex items-center rounded-md border border-amber-700/20 bg-amber-500/10 px-2.5 py-0.5 font-mono tabular-nums text-xs sm:text-[13px] font-semibold text-amber-700">
                  {activeChapter.startingPriceLabel}
                </span>
              </div>
            </div>

            {/* Active Showroom Service Title (Unbounded Display) */}
            <h2 className="mt-1.5 sm:mt-2 font-display font-semibold text-[clamp(1.2rem,2.8vw,2.35rem)] sm:text-[clamp(1.35rem,2.8vw,2.35rem)] leading-[1.08] tracking-[-0.025em] text-balance text-graphite">
              {activeChapter.title}
            </h2>

            {/* Concise 1-Line Summary (Plus Jakarta Sans) */}
            <p className="mt-1 font-sans text-xs sm:text-[15px] leading-snug text-slate-text line-clamp-1">
              {activeChapter.summary}
            </p>

            {/* Compact Scannable Deliverable Pills */}
            <ul
              className="mt-2 sm:mt-3 flex flex-wrap gap-1.5 sm:gap-2"
              aria-label={`${activeChapter.title} deliverables`}
            >
              {activeChapter.deliverables.map((item, idx) => (
                <li
                  key={item.label}
                  className={`${
                    idx === 2 ? "hidden sm:inline-flex" : "inline-flex"
                  } items-center gap-1.5 rounded-lg border border-graphite/10 bg-white/85 px-2 sm:px-2.5 py-0.5 sm:py-1 shadow-2xs`}
                >
                  <span className="font-sans text-[11px] sm:text-xs font-medium text-graphite">
                    {item.label}
                  </span>
                  <span className="font-mono tabular-nums text-[10px] sm:text-[11px] font-semibold text-amber-700 whitespace-nowrap">
                    {item.priceTag}
                  </span>
                </li>
              ))}
            </ul>
          </motion.div>
        </AnimatePresence>

        {/* Unified Showroom Controls (< 5 Dots >) + Direct CTA */}
        <div className="mt-2.5 sm:mt-4 flex items-center justify-between gap-2 border-t border-graphite/[0.08] pt-2 sm:pt-3">
          {/* Circular Previous / Next Arrows + 5 Clickable Dots */}
          <div
            className="flex items-center gap-0.5 sm:gap-1.5 shrink-0"
            role="group"
            aria-label="Showroom turntable controls"
          >
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous service"
              className="inline-flex min-h-[44px] min-w-[38px] sm:min-w-[44px] items-center justify-center rounded-full border border-graphite/15 bg-white/90 text-graphite shadow-2xs transition-colors hover:bg-graphite hover:text-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-0.5 sm:gap-1" role="tablist" aria-label="Showroom pedestals">
              {chapters.map((chapter) => {
                const isActive = chapter.index === safeIndex;
                return (
                  <button
                    key={chapter.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-current={isActive ? "step" : undefined}
                    aria-label={`Jump to service ${chapter.index + 1} of ${total}: ${chapter.title}`}
                    onClick={() => onSelectChapter(chapter.index)}
                    className="inline-flex min-h-[44px] min-w-[20px] sm:min-w-[34px] items-center justify-center rounded-full px-0.5 sm:px-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-graphite"
                  >
                    <span
                      className={`block h-1.5 sm:h-2 rounded-full transition-all duration-300 ${
                        isActive
                          ? "w-4 sm:w-7 bg-solar shadow-2xs"
                          : "w-1.5 sm:w-2 bg-graphite/25 hover:bg-graphite/50"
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
              className="inline-flex min-h-[44px] min-w-[38px] sm:min-w-[44px] items-center justify-center rounded-full border border-graphite/15 bg-white/90 text-graphite shadow-2xs transition-colors hover:bg-graphite hover:text-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Direct Configurator Pre-Selection CTA */}
          <button
            type="button"
            onClick={() => onAddToEstimate(activeChapter.familyId)}
            aria-label={`Add to My Estimate: ${activeChapter.title}`}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 sm:gap-2 rounded-xl bg-graphite px-3 sm:px-4 py-2 sm:py-2.5 font-sans text-xs sm:text-sm font-medium text-pearl shadow-xs transition-colors hover:bg-graphite/90 prismatic-border-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
          >
            <span className="sm:hidden">Add to Estimate</span>
            <span className="hidden sm:inline">Add to My Estimate</span>
            <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-solar" aria-hidden="true" />
          </button>
        </div>
      </article>
    </div>
  );
}
