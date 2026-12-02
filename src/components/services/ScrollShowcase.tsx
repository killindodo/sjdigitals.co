"use client";

import { useCallback, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { SHOWCASE_CHAPTERS } from "@/lib/studioChapters";
import { trackStudioEvent } from "@/lib/analytics";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";
import { SpecHud } from "@/components/services/SpecHud";

gsap.registerPlugin(ScrollTrigger, useGSAP);

function computePiecewiseChapterFloat(progress: number): number {
  if (progress <= 0.18) {
    return 0;
  }
  if (progress < 0.27) {
    return (progress - 0.18) / 0.09;
  }
  if (progress <= 0.43) {
    return 1;
  }
  if (progress < 0.52) {
    return 1 + (progress - 0.43) / 0.09;
  }
  if (progress <= 0.68) {
    return 2;
  }
  if (progress < 0.77) {
    return 2 + (progress - 0.68) / 0.09;
  }
  return 3;
}

export function ScrollShowcase() {
  const containerRef = useRef<HTMLElement | null>(null);
  const pinnedRef = useRef<HTMLDivElement | null>(null);
  const pinnedTriggerRef = useRef<ScrollTrigger | null>(null);

  const { scrollStateRef, reducedMotion, scrollToTarget } = useStudioRuntime();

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

      const setupPinnedShowcase = (scrollLength: string) => {
        const panels = gsap.utils.toArray<HTMLElement>("[data-chapter-panel]", rootEl);
        const dots = gsap.utils.toArray<HTMLElement>("[data-chapter-dot]", rootEl);
        const progressBar = rootEl.querySelector<HTMLElement>("[data-showcase-progress]");

        if (panels.length < 4) return;

        const panelLines = panels.map((panel) =>
          gsap.utils.toArray<HTMLElement>("[data-spec-line]", panel),
        );

        // Initial deterministic baseline states (transforms + opacity/autoAlpha only)
        gsap.set(panels[0], { autoAlpha: 1, y: 0 });
        gsap.set(panels.slice(1), { autoAlpha: 0, y: 18 });
        panelLines.forEach((lines) => {
          gsap.set(lines, { opacity: 0, y: 12 });
        });

        if (dots.length >= 4) {
          gsap.set(dots[0], { scaleX: 1, opacity: 1 });
          gsap.set(dots.slice(1), { scaleX: 0.35, opacity: 0.32 });
        }
        if (progressBar) {
          gsap.set(progressBar, { scaleX: 0 });
        }

        // 1. Pre-pin approach: sequentially reveal CH-01 deliverable lines & ramp showcaseWeight
        const entryTl = gsap.timeline({
          scrollTrigger: {
            id: "showcase-approach",
            trigger: rootEl,
            start: "top 80%",
            end: "top top",
            scrub: 0.35,
            onUpdate: (self) => {
              scrollStateRef.current.showcaseWeight = Math.max(0, Math.min(1, self.progress));
            },
            onLeaveBack: () => {
              scrollStateRef.current.showcaseWeight = 0;
            },
          },
        });

        if (panelLines[0].length > 0) {
          entryTl.fromTo(
            panelLines[0],
            { opacity: 0, y: 12 },
            {
              opacity: 1,
              y: 0,
              duration: 0.25,
              stagger: 0.14,
              ease: "power2.out",
            },
          );
        }

        // 2. Pinned 4-chapter scrubbed timeline (0 -> 4.0)
        const mainTl = gsap.timeline({
          scrollTrigger: {
            id: "showcase-pinned",
            trigger: pinnedEl,
            start: "top top",
            end: scrollLength,
            pin: true,
            pinSpacing: true,
            scrub: 0.45,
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
              const chapterCount = SHOWCASE_CHAPTERS.length;
              const scaled = p * chapterCount;
              const activeChapter = Math.min(chapterCount - 1, Math.floor(scaled));
              const chapterProgress =
                p >= 1 ? 1 : Math.max(0, Math.min(1, scaled - activeChapter));

              const state = scrollStateRef.current;
              state.showcaseWeight = 1;
              state.postShowcaseWeight = 0;
              state.activeChapter = activeChapter;
              state.chapterProgress = chapterProgress;
              state.chapterFloat = computePiecewiseChapterFloat(p);
            },
            onLeave: () => {
              const state = scrollStateRef.current;
              state.activeChapter = SHOWCASE_CHAPTERS.length - 1;
              state.chapterProgress = 1;
              state.chapterFloat = SHOWCASE_CHAPTERS.length - 1;
            },
            onLeaveBack: () => {
              const state = scrollStateRef.current;
              state.activeChapter = 0;
              state.chapterProgress = 0;
              state.chapterFloat = 0;
            },
          },
        });

        pinnedTriggerRef.current = mainTl.scrollTrigger ?? null;

        if (progressBar) {
          mainTl.fromTo(
            progressBar,
            { scaleX: 0 },
            { scaleX: 1, duration: 4, ease: "none" },
            0,
          );
        } else {
          mainTl.to({}, { duration: 4 }, 0);
        }

        // Crossfade chapters [0->1], [1->2], [2->3] + sequential line-by-line deliverable reveals
        for (let i = 1; i < panels.length; i += 1) {
          const transitionAt = i - 0.28; // 0.72, 1.72, 2.72
          const prevPanel = panels[i - 1];
          const nextPanel = panels[i];
          const nextLines = panelLines[i];

          mainTl.to(
            prevPanel,
            {
              autoAlpha: 0,
              y: -16,
              duration: 0.24,
              ease: "power2.inOut",
            },
            transitionAt,
          );

          if (dots[i - 1]) {
            mainTl.to(
              dots[i - 1],
              { scaleX: 0.35, opacity: 0.32, duration: 0.2, ease: "power2.out" },
              transitionAt,
            );
          }

          mainTl.fromTo(
            nextPanel,
            { autoAlpha: 0, y: 18 },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.24,
              ease: "power2.out",
            },
            transitionAt + 0.2,
          );

          if (dots[i]) {
            mainTl.to(
              dots[i],
              { scaleX: 1, opacity: 1, duration: 0.2, ease: "power2.out" },
              transitionAt + 0.2,
            );
          }

          if (nextLines.length > 0) {
            mainTl.fromTo(
              nextLines,
              { opacity: 0, y: 12 },
              {
                opacity: 1,
                y: 0,
                duration: 0.14,
                stagger: 0.085,
                ease: "power2.out",
              },
              transitionAt + 0.32,
            );
          }
        }

        // 3. Post-pin exit: fade showcaseWeight -> 0 and ramp postShowcaseWeight -> 1
        ScrollTrigger.create({
          id: "showcase-exit",
          trigger: rootEl,
          start: "bottom bottom",
          end: "bottom top",
          scrub: true,
          onUpdate: (self) => {
            const p = Math.max(0, Math.min(1, self.progress));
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
        setupPinnedShowcase("+=320%");
        return () => {
          pinnedTriggerRef.current = null;
        };
      });

      mm.add("(max-width: 767px)", () => {
        setupPinnedShowcase("+=210%");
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

  const handleSelectChapter = useCallback(
    (chapterIndex: number) => {
      const st = pinnedTriggerRef.current;
      if (st) {
        const clampedIndex = Math.max(0, Math.min(SHOWCASE_CHAPTERS.length - 1, chapterIndex));
        const targetRatio = Math.min(
          0.92,
          (clampedIndex + 0.48) / SHOWCASE_CHAPTERS.length,
        );
        const targetY = st.start + targetRatio * (st.end - st.start);
        scrollToTarget(targetY);
        return;
      }

      const chapter = SHOWCASE_CHAPTERS[chapterIndex];
      if (chapter) {
        scrollToTarget(`#showcase-chapter-${chapter.key}`);
      }
    },
    [scrollToTarget],
  );

  const handleConfigureStudioMap = useCallback(
    (chapterKey: string) => {
      trackStudioEvent("nav_cta_click", {
        cta_location: "spec_hud",
        service_category: chapterKey,
      });
      scrollToTarget("#studio-map");
    },
    [scrollToTarget],
  );

  if (reducedMotion) {
    return (
      <section
        id="showcase"
        ref={containerRef}
        className="relative z-20 scroll-mt-20 py-16 md:py-24 pointer-events-auto"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="mb-10 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-slate-text mb-2">
              Studio Hardware &amp; Service Chapters
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-graphite">
              Four Disciplines Engineered Under One Roof.
            </h2>
          </div>

          <SpecHud
            chapters={SHOWCASE_CHAPTERS}
            reducedMotion={true}
            onConfigureStudioMap={handleConfigureStudioMap}
          />
        </div>
      </section>
    );
  }

  return (
    <section
      id="showcase"
      ref={containerRef}
      className="relative z-20 scroll-mt-16 pointer-events-none"
    >
      <div ref={pinnedRef} className="relative h-[100dvh] w-full overflow-hidden">
        <div className="relative mx-auto h-full w-full max-w-7xl px-3 sm:px-6 lg:px-10">
          {/* Desktop: anchored left column leaving right 54% unobstructed for 3D stage and clearing the fixed header.
              Mobile: anchored lower half leaving upper 45% clear for centered 3D hardware. */}
          <div className="absolute bottom-3 left-3 right-3 max-h-[54dvh] md:max-h-[calc(100dvh-6.25rem)] md:bottom-auto md:top-[calc(50%+2.25rem)] md:-translate-y-1/2 md:left-6 lg:left-10 md:right-auto md:w-[46%] lg:w-[44%] z-20 pointer-events-auto">
            <SpecHud
              chapters={SHOWCASE_CHAPTERS}
              reducedMotion={false}
              onSelectChapter={handleSelectChapter}
              onConfigureStudioMap={handleConfigureStudioMap}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
