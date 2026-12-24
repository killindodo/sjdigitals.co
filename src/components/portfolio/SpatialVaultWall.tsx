"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ExternalLink,
  Globe,
  Layers,
  MessageCircle,
  X,
} from "lucide-react";
import { BRAND_CONFIG } from "@/data/brand";
import type { PortfolioItem, PortfolioShowcaseItem } from "@/data/portfolio";
import { PRODUCT_FAMILY_BY_ID } from "@/data/services";
import { trackStudioEvent } from "@/lib/analytics";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";

interface SpatialVaultWallProps {
  items: readonly PortfolioShowcaseItem[];
  reducedMotion: boolean;
  onScopeStation: (item: PortfolioItem) => void;
}

const SERVICE_ACCENT_WASH: Record<string, string> = {
  "web-digital-menus": "rgba(56, 189, 248, 0.22)",
  "nfc-smart-cards": "rgba(168, 85, 247, 0.22)",
  "brand-print-identity": "rgba(245, 158, 11, 0.24)",
  "local-growth-listings": "rgba(52, 168, 83, 0.22)",
  "digital-invites-creatives": "rgba(234, 88, 12, 0.24)",
};

function getHostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function buildInquiryHref(item: PortfolioItem): string {
  const station = PRODUCT_FAMILY_BY_ID[item.familyId];
  const msg = `Hi Suryajyoti Digitals, I saw "${item.title}" in your spatial portfolio and would like something similar (${station.title}).`;
  return `${BRAND_CONFIG.whatsappBaseUrl}?text=${encodeURIComponent(msg)}`;
}

function VaultTile({
  item,
  index,
  isHeroTile,
  reducedMotion,
  onInspect,
}: {
  item: PortfolioShowcaseItem;
  index: number;
  isHeroTile: boolean;
  reducedMotion: boolean;
  onInspect: (item: PortfolioShowcaseItem) => void;
}) {
  const cardRef = useRef<HTMLButtonElement | null>(null);
  const accent = SERVICE_ACCENT_WASH[item.familyId] ?? "rgba(245,158,11,0.22)";
  const imgSrc = item.imageSrc ?? "/media/fulllogo-with-bg.webp";
  const isLogo =
    item.mediaType === "image" &&
    (item.id.includes("logo") || item.id.includes("crest"));
  const host = item.liveUrl ? getHostLabel(item.liveUrl) : null;

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (reducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    cardRef.current.style.setProperty("--vault-ry", `${(nx * 7).toFixed(2)}deg`);
    cardRef.current.style.setProperty("--vault-rx", `${(-ny * 6).toFixed(2)}deg`);
    cardRef.current.style.setProperty("--vault-mx", `${((nx + 0.5) * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty("--vault-my", `${((ny + 0.5) * 100).toFixed(1)}%`);
  };

  const handlePointerLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.setProperty("--vault-ry", "0deg");
    cardRef.current.style.setProperty("--vault-rx", "0deg");
    cardRef.current.style.setProperty("--vault-mx", "50%");
    cardRef.current.style.setProperty("--vault-my", "30%");
  };

  return (
    <motion.button
      ref={cardRef}
      type="button"
      onClick={() => onInspect(item)}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      data-cursor-label="OPEN"
      initial={reducedMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: reducedMotion ? 0 : 0.45,
        delay: reducedMotion ? 0 : Math.min(index * 0.04, 0.24),
        ease: [0.16, 1, 0.3, 1],
      }}
      style={{
        transform: reducedMotion
          ? undefined
          : "perspective(1100px) rotateX(var(--vault-rx, 0deg)) rotateY(var(--vault-ry, 0deg))",
        transformStyle: "preserve-3d",
      }}
      className={`group relative flex flex-col overflow-hidden rounded-3xl border border-white/70 bg-pearl/92 text-left shadow-[0_18px_46px_-18px_rgba(17,19,24,0.18)] ring-1 ring-graphite/8 transition-[transform,box-shadow] duration-200 ease-out hover:shadow-[0_28px_60px_-20px_rgba(17,19,24,0.28)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
        isHeroTile ? "md:col-span-2 md:row-span-2" : "md:col-span-1"
      }`}
    >
      {/* Pointer-tracked radial spotlight (zero blur-filter overhead) */}
      {!reducedMotion ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: `radial-gradient(280px circle at var(--vault-mx, 50%) var(--vault-my, 30%), ${accent}, transparent 72%)`,
          }}
        />
      ) : null}

      {/* Visual frame */}
      <div
        className={`relative w-full overflow-hidden ${
          isHeroTile ? "aspect-[16/11] md:flex-1 md:min-h-[300px]" : "aspect-[16/10]"
        } ${isLogo ? "bg-white/90" : "bg-graphite/6"}`}
      >
        <Image
          src={imgSrc}
          alt={item.title}
          fill
          sizes={
            isHeroTile
              ? "(max-width: 768px) 100vw, 66vw"
              : "(max-width: 768px) 100vw, 33vw"
          }
          className={`transition-transform duration-500 ease-out group-hover:scale-[1.045] ${
            isLogo ? "object-contain p-7" : "object-cover object-top"
          }`}
        />

        {/* Subtle gradient floor for floating depth badges */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-graphite/55 via-graphite/15 to-transparent"
        />

        {/* Floating top badges */}
        <div className="relative z-10 flex items-center justify-between gap-2 p-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-pearl/90 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-graphite shadow-2xs">
            {item.mediaType === "web" ? (
              <Globe className="h-3 w-3 text-solar" aria-hidden="true" />
            ) : (
              <Layers className="h-3 w-3 text-solar" aria-hidden="true" />
            )}
            <span>{String(index + 1).padStart(2, "0")}</span>
          </span>

          {host ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-white/50 bg-graphite/82 px-2.5 py-1 font-mono text-[10px] text-pearl shadow-2xs">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              <span className="truncate max-w-[140px]">{host}</span>
            </span>
          ) : null}
        </div>

        {/* Bottom quick-inspect cue */}
        <div className="pointer-events-none absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 rounded-full bg-pearl/92 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-graphite shadow-sm transition-transform duration-300 group-hover:-translate-y-0.5">
          <span>Inspect</span>
          <ArrowUpRight className="h-3 w-3 text-solar" aria-hidden="true" />
        </div>
      </div>

      {/* Crisp caption plate */}
      <div className="relative z-10 flex flex-col gap-1 p-4">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-text">
          {item.category}
        </span>
        <h3
          className={`font-semibold tracking-tight text-graphite ${
            isHeroTile ? "text-lg sm:text-xl" : "text-sm sm:text-base"
          }`}
        >
          {item.title}
        </h3>
        <p className="text-xs sm:text-sm leading-relaxed text-slate-text line-clamp-2">
          {item.summary}
        </p>
      </div>
    </motion.button>
  );
}

/**
 * VisionOS-style asymmetric Spatial Depth Wall with pointer-tilt tiles
 * and a clean click-to-inspect Quick-View modal.
 */
export function SpatialVaultWall({
  items,
  reducedMotion,
  onScopeStation,
}: SpatialVaultWallProps) {
  const { setScrollLocked } = useStudioRuntime();
  const [selectedItem, setSelectedItem] = useState<PortfolioShowcaseItem | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const selectedIdRef = useRef<string | null>(null);
  useEffect(() => {
    selectedIdRef.current = selectedItem?.id ?? null;
  }, [selectedItem]);

  const isModalOpen = Boolean(selectedItem);

  // Lifecycle effect keyed strictly on open/close so ArrowLeft/ArrowRight never tear down lock or focus
  useEffect(() => {
    if (!isModalOpen) return;
    prevFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setScrollLocked(true);
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 20);
    const onTrap = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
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
  }, [isModalOpen, setScrollLocked]);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedItem(null);
      } else if (event.key === "ArrowRight" && items.length > 1) {
        const curIdx = items.findIndex((entry) => entry.id === selectedIdRef.current);
        setSelectedItem(items[(curIdx + 1) % items.length] ?? null);
      } else if (event.key === "ArrowLeft" && items.length > 1) {
        const curIdx = items.findIndex((entry) => entry.id === selectedIdRef.current);
        setSelectedItem(items[(curIdx - 1 + items.length) % items.length] ?? null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isModalOpen, items]);

  const handleInspect = (item: PortfolioShowcaseItem) => {
    trackStudioEvent("portfolio_item_view", {
      portfolio_id: item.id,
      service_category: item.familyId,
    });
    setSelectedItem(item);
  };

  return (
    <div className="relative">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5 auto-rows-auto">
        {items.map((item, idx) => (
          <VaultTile
            key={item.id}
            item={item}
            index={idx}
            isHeroTile={idx === 0 && items.length >= 4}
            reducedMotion={reducedMotion}
            onInspect={handleInspect}
          />
        ))}
      </div>

      {/* Spatial Quick-Inspect Lightbox */}
      <AnimatePresence>
        {selectedItem ? (
          <motion.div
            key="vault-inspect-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={selectedItem.title}
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.2 }}
            onClick={() => setSelectedItem(null)}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-graphite/55 p-4 sm:p-6 backdrop-blur-sm"
          >
            <motion.div
              ref={dialogRef}
              initial={reducedMotion ? false : { opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
              transition={
                reducedMotion
                  ? { duration: 0.01 }
                  : { type: "spring", stiffness: 280, damping: 26 }
              }
              onClick={(event) => event.stopPropagation()}
              className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-white/75 bg-pearl shadow-[0_32px_90px_rgba(10,12,18,0.42)]"
            >
              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close project preview"
                className="absolute right-3 top-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-pearl/92 text-graphite shadow-sm transition-colors hover:bg-graphite hover:text-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="relative aspect-[16/10] w-full overflow-hidden bg-graphite/5">
                <Image
                  src={selectedItem.imageSrc ?? "/media/fulllogo-with-bg.webp"}
                  alt={selectedItem.title}
                  fill
                  sizes="(max-width: 768px) 95vw, 768px"
                  className={
                    selectedItem.mediaType === "image" &&
                    (selectedItem.id.includes("logo") ||
                      selectedItem.id.includes("crest"))
                      ? "object-contain p-10 bg-white"
                      : "object-cover object-top"
                  }
                />
              </div>

              <div className="p-5 sm:p-7 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-graphite/12 bg-white px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-graphite">
                    {selectedItem.category}
                  </span>
                  <span className="rounded-full bg-graphite/6 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-text">
                    {PRODUCT_FAMILY_BY_ID[selectedItem.familyId].title}
                  </span>
                </div>

                <div>
                  <h3 className="font-sans text-xl sm:text-2xl font-semibold tracking-tight text-graphite">
                    {selectedItem.title}
                  </h3>
                  <p className="mt-2 text-sm sm:text-base leading-relaxed text-slate-text">
                    {selectedItem.summary}
                  </p>
                </div>

                <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {selectedItem.highlights.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-center gap-2 rounded-xl border border-graphite/8 bg-white/80 px-3 py-2 text-xs text-graphite"
                    >
                      <Check className="h-3.5 w-3.5 shrink-0 text-solar" aria-hidden="true" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-graphite/10">
                  {selectedItem.liveUrl ? (
                    <a
                      href={selectedItem.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-2 bg-graphite px-5 py-2.5 text-sm font-medium text-pearl hover:bg-graphite/95"
                    >
                      <ExternalLink className="h-4 w-4 text-solar" aria-hidden="true" />
                      <span>Visit Live Site</span>
                    </a>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedItem;
                      setSelectedItem(null);
                      onScopeStation(target);
                    }}
                    className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-2 border border-graphite/15 bg-white px-5 py-2.5 text-sm font-medium text-graphite hover:bg-graphite/5 cursor-pointer"
                  >
                    <span>Get Similar Site</span>
                    <ArrowRight className="h-4 w-4 text-solar" aria-hidden="true" />
                  </button>

                  <a
                    href={buildInquiryHref(selectedItem)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-2 border border-graphite/15 bg-white px-4 py-2.5 text-sm font-medium text-graphite hover:bg-graphite/5"
                  >
                    <MessageCircle className="h-4 w-4 text-solar" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
