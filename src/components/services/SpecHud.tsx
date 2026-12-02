"use client";

import { ArrowRight, Check, Clock } from "lucide-react";
import type { ShowcaseChapterSpec } from "@/lib/studioChapters";

export interface SpecHudProps {
  chapters: readonly ShowcaseChapterSpec[];
  reducedMotion: boolean;
  onSelectChapter?: (chapterIndex: number) => void;
  onConfigureStudioMap: (chapterKey: string) => void;
}

function ChapterCardContent({
  chapter,
  onConfigureStudioMap,
  isStaticMode,
}: {
  chapter: ShowcaseChapterSpec;
  onConfigureStudioMap: (chapterKey: string) => void;
  isStaticMode: boolean;
}) {
  return (
    <>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-md border border-solar/25 bg-solar/10 px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-amber-800">
            {chapter.code}
          </span>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-text">
              <Clock className="h-3 w-3 text-solar" aria-hidden="true" />
              <span>{chapter.turnaround}</span>
            </span>
            <span className="inline-flex items-center rounded-md border border-graphite/12 bg-graphite/[0.06] px-2.5 py-0.5 font-mono text-xs font-semibold text-graphite">
              {chapter.startingPriceLabel}
            </span>
          </div>
        </div>

        <p className="hidden sm:block mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-text">
          {chapter.eyebrow}
        </p>

        <h3 className="mt-1.5 sm:mt-1 font-display text-lg sm:text-xl md:text-2xl font-semibold tracking-tight text-graphite">
          {chapter.title}
        </h3>

        <p className="hidden sm:block mt-1.5 text-sm leading-relaxed text-slate-text">
          {chapter.summary}
        </p>
      </div>

      <ul className="my-2 sm:my-4 space-y-1.5 md:space-y-2">
        {chapter.deliverables.map((item) => (
          <li
            key={item.label}
            data-spec-line={isStaticMode ? undefined : "true"}
            className="flex items-center justify-between gap-2 rounded-xl border border-graphite/[0.08] bg-white/80 px-2.5 py-1.5 sm:px-3.5 sm:py-2.5 shadow-2xs will-change-transform"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Check className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0 text-solar" aria-hidden="true" />
              <span className="text-[11px] sm:text-[13px] md:text-sm font-medium text-graphite leading-snug">
                {item.label}
              </span>
            </div>
            <span className="shrink-0 rounded-md border border-graphite/10 bg-pearl px-2 py-0.5 font-mono text-[10px] md:text-xs font-semibold text-graphite whitespace-nowrap">
              {item.priceTag}
            </span>
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between gap-3 border-t border-graphite/[0.08] pt-2.5 sm:pt-3">
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-slate-text truncate">
          {chapter.accentNote}
        </span>

        <button
          type="button"
          onClick={() => onConfigureStudioMap(chapter.key)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-graphite px-3.5 py-2 text-xs sm:text-sm font-medium text-pearl shadow-xs transition-colors hover:bg-graphite/90 prismatic-border-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
        >
          <span>Build Your Package</span>
          <ArrowRight className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
        </button>
      </div>
    </>
  );
}

export function SpecHud({
  chapters,
  reducedMotion,
  onSelectChapter,
  onConfigureStudioMap,
}: SpecHudProps) {
  if (reducedMotion) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {chapters.map((chapter) => (
          <article
            key={chapter.key}
            id={`showcase-chapter-${chapter.key}`}
            className="glass-surface prismatic-border-hover rounded-2xl p-6 shadow-sm flex flex-col justify-between"
          >
            <ChapterCardContent
              chapter={chapter}
              onConfigureStudioMap={onConfigureStudioMap}
              isStaticMode={true}
            />
          </article>
        ))}
      </div>
    );
  }

  return (
    <div className="glass-surface rounded-2xl border border-graphite/12 shadow-lg overflow-hidden flex flex-col">
      {/* Hairline scroll-scrubbed progress bar */}
      <div className="h-[2px] w-full bg-graphite/[0.07]" aria-hidden="true">
        <div
          data-showcase-progress
          className="h-full w-full origin-left bg-solar scale-x-0 will-change-transform"
        />
      </div>

      {/* HUD Header with chapter progress indicator dots */}
      <div className="flex items-center justify-between gap-3 border-b border-graphite/[0.08] px-4 py-2.5 md:px-6 md:py-3.5">
        <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-slate-text">
          Specification HUD // 04 Chapters
        </span>

        <div className="flex items-center gap-1.5" role="group" aria-label="Showcase chapters">
          {chapters.map((chapter) => (
            <button
              key={chapter.key}
              type="button"
              onClick={() => onSelectChapter?.(chapter.index)}
              aria-label={`Jump to chapter ${chapter.index + 1}: ${chapter.title}`}
              className="group inline-flex items-center justify-center rounded-full p-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-graphite"
            >
              <span
                data-chapter-dot={chapter.index}
                className="block h-1.5 w-5 sm:w-6 origin-left rounded-full bg-graphite will-change-transform"
              />
            </button>
          ))}
        </div>
      </div>

      {/* Stacked chapter cards occupying a single CSS grid cell for zero layout shifts */}
      <div className="grid max-h-[calc(54dvh-46px)] overflow-y-auto md:max-h-[calc(100dvh-10rem)] md:overflow-visible">
        {chapters.map((chapter) => (
          <article
            key={chapter.key}
            id={`showcase-chapter-${chapter.key}`}
            data-chapter-panel={chapter.index}
            className="col-start-1 row-start-1 flex flex-col justify-between p-4 sm:p-5 md:p-6 will-change-transform"
          >
            <ChapterCardContent
              chapter={chapter}
              onConfigureStudioMap={onConfigureStudioMap}
              isStaticMode={false}
            />
          </article>
        ))}
      </div>
    </div>
  );
}
