"use client";

import { useCallback, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { ProductFamilyId } from "@/data/services";
import { SHOWCASE_CHAPTERS } from "@/lib/studioChapters";
import { trackStudioEvent } from "@/lib/analytics";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";
import { SpecHud } from "@/components/services/SpecHud";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const MAX_INDEX = SHOWCASE_CHAPTERS.length - 1; // 4 across 5 pedestals

export function ScrollShowcase() {
  const containerRef = useRef<HTMLElement | null>(null);
  const pinnedRef = useRef<HTMLDivElement | null>(null);
  const pinnedTriggerRef = useRef<ScrollTrigger | null>(null);
  const lastChapterRef = useRef(0);

  const [activeChapterIndex, setActiveChapterIndex] = useState(0);
  const [scrollDirection, setScrollDirection] = useState(1);

  const {
    scrollStateRef,
    reducedMotion,
    scrollToTarget,
    openServiceInfo,
    requestServicePreselect,
  } = useStudioRuntime();

  useGSAP(
    () => {
      if (reducedMotion || !containerRef.current || !pinnedRef.current) {
        scrollStateRef.current.showcaseWeight = 0;
        scrollStateRef.current.postShowcaseWeight = 0;
        scrollStateRef.current.chapterFloat = 0;
        scrollStateRef.current.activeChapter = 0;
        scrollStateRef.current.chapterProgress = 0;
        return;
      }

      const rootEl = containerRef.current;
      const pinnedEl = pinnedRef.current;
      const mm = gsap.matchMedia();

      const syncDiscreteChapter = (nextIndex: number) => {
        if (nextIndex !== lastChapterRef.current) {
          setScrollDirection(nextIndex > lastChapterRef.current ? 1 : -1);
          lastChapterRef.current = nextIndex;
          setActiveChapterIndex(nextIndex);
        }
      };

      const setupPinnedShowroom = (scrollLength: string) => {
        // 1. Pre-pin approach: smoothly ramp showcaseWeight 0 -> 1 as showroom enters
        ScrollTrigger.create({
          id: "showcase-approach",
          trigger: rootEl,
          start: "top 80%",
          end: "top top",
          scrub: 0.35,
          onUpdate: (self) => {
            const state = scrollStateRef.current;
            state.showcaseWeight = Math.max(0, Math.min(1, self.progress));
            state.postShowcaseWeight = 0;
          },
          onLeaveBack: () => {
            scrollStateRef.current.showcaseWeight = 0;
          },
        });

        // 2. Pinned 5-pedestal turntable scrubbed ScrollTrigger (0 -> 4)
        const pinnedTrigger = ScrollTrigger.create({
          id: "showcase-pinned",
          trigger: pinnedEl,
          start: "top top",
          end: scrollLength,
          pin: true,
          pinSpacing: true,
          scrub: 0.3,
          anticipatePin: 1,
          onEnter: () => {
            const state = scrollStateRef.current;
            state.showcaseWeight = 1;
            state.postShowcaseWeight = 0;
          },
          onEnterBack: () => {
            const state = scrollStateRef.current;
            state.showcaseWeight = 1;
            state.postShowcaseWeight = 0;
          },
          onUpdate: (self) => {
            const p = Math.max(0, Math.min(1, self.progress));
            const floatIndex = p * MAX_INDEX;
            const nextChapter = Math.min(MAX_INDEX, Math.round(floatIndex));

            const state = scrollStateRef.current;
            if (p < 0.995) {
              state.showcaseWeight = 1;
              state.postShowcaseWeight = 0;
            }
            state.chapterFloat = floatIndex;
            state.activeChapter = nextChapter;
            state.chapterProgress = p;

            syncDiscreteChapter(nextChapter);
          },
          onLeave: () => {
            const state = scrollStateRef.current;
            state.chapterFloat = MAX_INDEX;
            state.activeChapter = MAX_INDEX;
            state.chapterProgress = 1;
            syncDiscreteChapter(MAX_INDEX);
          },
          onLeaveBack: () => {
            const state = scrollStateRef.current;
            state.chapterFloat = 0;
            state.activeChapter = 0;
            state.chapterProgress = 0;
            syncDiscreteChapter(0);
          },
        });

        pinnedTriggerRef.current = pinnedTrigger;

        // 3. Post-pin exit: smoothly fade showcaseWeight -> 0 before #studio-map reaches top
        ScrollTrigger.create({
          id: "showcase-exit",
          trigger: rootEl,
          start: "bottom bottom",
          end: "bottom 70%",
          scrub: true,
          onUpdate: (self) => {
            const p = Math.max(0, Math.min(1, self.progress));
            if (p <= 0) return;
            scrollStateRef.current.postShowcaseWeight = p;
            scrollStateRef.current.showcaseWeight = 1 - p;
          },
          onLeaveBack: () => {
            scrollStateRef.current.postShowcaseWeight = 0;
            scrollStateRef.current.showcaseWeight = 1;
          },
          onLeave: () => {
            scrollStateRef.current.postShowcaseWeight = 1;
            scrollStateRef.current.showcaseWeight = 0;
          },
        });
      };

      mm.add("(min-width: 768px)", () => {
        setupPinnedShowroom("+=380%");
        return () => {
          pinnedTriggerRef.current = null;
        };
      });

      mm.add("(max-width: 767px)", () => {
        setupPinnedShowroom("+=250%");
        return () => {
          pinnedTriggerRef.current = null;
        };
      });

      return () => {
        pinnedTriggerRef.current = null;
        mm.revert();
      };
    },
    { scope: containerRef, dependencies: [reducedMotion], revertOnUpdate: true },
  );

  // CRITICAL SYNC RULE: Compute exact ScrollTrigger offset and glide via Lenis
  const handleSelectChapter = useCallback(
    (targetIndex: number) => {
      const clampedIndex = Math.max(0, Math.min(MAX_INDEX, targetIndex));

      if (reducedMotion) {
        setScrollDirection(clampedIndex >= lastChapterRef.current ? 1 : -1);
        lastChapterRef.current = clampedIndex;
        setActiveChapterIndex(clampedIndex);
        return;
      }

      const st = pinnedTriggerRef.current;
      if (st) {
        const rawTargetY = st.start + (clampedIndex / MAX_INDEX) * (st.end - st.start);
        // Stay 1px inside pin bounds so index 0 and index 4 stay cleanly pinned
        const safeTargetY = Math.max(
          st.start + 1,
          Math.min(st.end - 1, rawTargetY),
        );
        scrollToTarget(safeTargetY, { duration: 0.85 });
        return;
      }

      lastChapterRef.current = clampedIndex;
      setActiveChapterIndex(clampedIndex);
    },
    [reducedMotion, scrollToTarget],
  );

  const handleExploreService = useCallback(
    (familyId: ProductFamilyId) => {
      trackStudioEvent("portfolio_item_view", {
        service_category: familyId,
        cta_location: "showroom_explore_samples",
      });
      openServiceInfo(familyId);
    },
    [openServiceInfo],
  );

  const handleAddToEstimate = useCallback(
    (familyId: ProductFamilyId) => {
      requestServicePreselect(familyId);
      trackStudioEvent("studio_station_select", {
        station_id: familyId,
        cta_location: "showroom_spec_plate",
      });
      scrollToTarget("#studio-map");
    },
    [requestServicePreselect, scrollToTarget],
  );

  if (reducedMotion) {
    return (
      <section
        id="services-showroom"
        ref={containerRef}
        aria-labelledby="services-showroom-heading"
        className="relative z-20 scroll-mt-20 py-14 md:py-20 pointer-events-auto"
      >
        <span
          id="showcase"
          className="absolute top-0 left-0 scroll-mt-16"
          aria-hidden="true"
        />
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="mb-6 text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-text mb-2">
              Interactive Service Showroom // 05 Disciplines
            </p>
            <h2
              id="services-showroom-heading"
              className="font-sans text-2xl sm:text-3xl font-semibold tracking-tight text-graphite"
            >
              Explore Our 5 Digital &amp; Hardware Services
            </h2>
          </div>

          <SpecHud
            chapters={SHOWCASE_CHAPTERS}
            activeIndex={activeChapterIndex}
            direction={scrollDirection}
            reducedMotion={true}
            onSelectChapter={handleSelectChapter}
            onExploreService={handleExploreService}
            onAddToEstimate={handleAddToEstimate}
          />
        </div>
      </section>
    );
  }

  return (
    <section
      id="services-showroom"
      ref={containerRef}
      aria-label="Interactive Service Showroom"
      className="relative z-20 scroll-mt-16 pointer-events-none"
    >
      <span
        id="showcase"
        className="absolute top-0 left-0 scroll-mt-16"
        aria-hidden="true"
      />
      <div ref={pinnedRef} className="relative h-[100dvh] w-full overflow-hidden">
        {/* Centered Spec Plate anchored in lower ~38%, keeping upper ~58% clear for the 3D Showroom Turntable */}
        <div className="absolute bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-[760px] z-20 pointer-events-auto">
          <SpecHud
            chapters={SHOWCASE_CHAPTERS}
            activeIndex={activeChapterIndex}
            direction={scrollDirection}
            reducedMotion={false}
            onSelectChapter={handleSelectChapter}
            onExploreService={handleExploreService}
            onAddToEstimate={handleAddToEstimate}
          />
        </div>
      </div>
    </section>
  );
}
