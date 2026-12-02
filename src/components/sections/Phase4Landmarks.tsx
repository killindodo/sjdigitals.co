"use client";

import { useEffect, useRef } from "react";
import { ArrowUpRight, Clock, Layers, MessageCircle, PlayCircle } from "lucide-react";
import { PRODUCT_FAMILIES } from "@/data/services";
import { PORTFOLIO_ITEMS } from "@/data/portfolio";
import { buildWhatsAppInquiryUrl, formatInr } from "@/lib/quotation";
import { trackStudioEvent } from "@/lib/analytics";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";

export function Phase4Landmarks() {
  const workSectionRef = useRef<HTMLElement | null>(null);
  const { isGpuPaused, setGpuPaused } = useStudioRuntime();

  useEffect(() => {
    const target = workSectionRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setGpuPaused("video-grid", Boolean(entry?.isIntersecting));
      },
      { threshold: 0.12 },
    );

    observer.observe(target);
    return () => {
      observer.disconnect();
      setGpuPaused("video-grid", false);
    };
  }, [setGpuPaused]);

  const quickWhatsAppUrl = buildWhatsAppInquiryUrl({
    stationIds: ["web-digital-menus", "nfc-smart-cards"],
  });

  return (
    <>
      {/* Studio Map Landmark (Phase 4 Configurator target) */}
      <section
        id="studio-map"
        className="relative z-20 scroll-mt-20 border-t border-graphite/10 bg-pearl/92 backdrop-blur-md py-16 md:py-24 pointer-events-auto"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between mb-10">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-slate-text mb-2.5">
                <Layers className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                <span>STN-01..STN-05 // Interactive Studio Map</span>
              </div>
              <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-graphite">
                Select Your Studio Stations &amp; Build a Scope.
              </h2>
              <p className="mt-2.5 text-base leading-relaxed text-slate-text">
                Transparent INR starting bands across all five studio disciplines. Combine
                stations for multi-service project delivery.
              </p>
            </div>

            <a
              href={quickWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackStudioEvent("whatsapp_cta_click", { cta_location: "studio_map_preview" })
              }
              className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl bg-graphite px-5 py-3 text-sm font-medium text-pearl shadow-sm transition-colors hover:bg-graphite/90 prismatic-border-hover"
            >
              <MessageCircle className="h-4 w-4 text-solar" aria-hidden="true" />
              <span>Discuss Scope on WhatsApp</span>
              <ArrowUpRight className="h-4 w-4 text-pearl/70" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PRODUCT_FAMILIES.map((family) => (
              <article
                key={family.id}
                className="glass-surface prismatic-border-hover rounded-2xl p-6 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-mono text-xs uppercase tracking-[0.14em] text-amber-800 bg-solar/10 border border-solar/20 rounded-md px-2 py-0.5">
                      {family.stationCode}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-text">
                      <Clock className="h-3 w-3 text-solar" aria-hidden="true" />
                      {family.turnaround}
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-semibold tracking-tight text-graphite">
                    {family.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-text">
                    {family.tagline}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-graphite/[0.08] pt-3.5">
                  <span className="font-mono text-xs uppercase tracking-[0.12em] text-slate-text">
                    Starting At
                  </span>
                  <span className="font-mono text-sm font-semibold text-graphite">
                    From {formatInr(family.startingPriceInr)}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Selected Work Landmark (wired with IntersectionObserver -> GPU auto-pause) */}
      <section
        id="selected-work"
        ref={workSectionRef}
        className="relative z-20 scroll-mt-20 border-t border-graphite/10 bg-pearl py-16 md:py-24 pointer-events-auto"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-10">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate-text mb-2.5">
                Selected Work // Shipped Deployments &amp; Motion Assets
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-graphite">
                Verified Production Websites, Hardware &amp; Brand Systems.
              </h2>
            </div>

            <div
              className="inline-flex items-center gap-2 self-start rounded-full border border-graphite/12 bg-white/80 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-text"
              aria-live="polite"
            >
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  isGpuPaused ? "bg-solar" : "bg-graphite/35"
                }`}
                aria-hidden="true"
              />
              <span>
                {isGpuPaused
                  ? "3D Stage Auto-Paused // Media Focus"
                  : "3D Stage Ready"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {PORTFOLIO_ITEMS.slice(0, 6).map((item) => (
              <article
                key={item.id}
                className="glass-surface prismatic-border-hover rounded-2xl p-6 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-text">
                      {item.category}
                    </span>
                    {item.mediaType === "video" ? (
                      <PlayCircle className="h-4 w-4 text-solar shrink-0" aria-hidden="true" />
                    ) : null}
                  </div>
                  <h3 className="font-display text-lg font-semibold tracking-tight text-graphite">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-text">
                    {item.summary}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-graphite/[0.08] pt-3.5 text-xs">
                  <span className="font-mono text-slate-text">{item.highlights[0]}</span>
                  {item.liveUrl ? (
                    <a
                      href={item.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackStudioEvent("portfolio_item_view", {
                          portfolio_id: item.id,
                          station_id: item.familyId,
                        })
                      }
                      className="inline-flex items-center gap-1 font-medium text-graphite hover:text-amber-800 transition-colors"
                    >
                      <span>Live Build</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="font-mono uppercase tracking-[0.12em] text-amber-800">
                      Studio Master
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
