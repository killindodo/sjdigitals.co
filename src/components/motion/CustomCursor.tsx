"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";

const INTERACTIVE_SELECTOR =
  'a[href], button:not([disabled]), [role="button"], [role="tab"], input:not([type="hidden"]), textarea, select, [data-cursor-label]';

const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";

function subscribeFinePointer(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia(FINE_POINTER_QUERY);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getFinePointerSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia(FINE_POINTER_QUERY).matches;
}

function getFinePointerServerSnapshot(): boolean {
  return false;
}

export function CustomCursor() {
  const { reducedMotion } = useStudioRuntime();
  const finePointerMatches = useSyncExternalStore(
    subscribeFinePointer,
    getFinePointerSnapshot,
    getFinePointerServerSnapshot,
  );

  const enabled = finePointerMatches && !reducedMotion;

  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let targetX = -120;
    let targetY = -120;
    let ringX = -120;
    let ringY = -120;
    let isVisible = false;
    let isHovering = false;
    let isPressed = false;
    let activeLabel = "";
    let rafId = 0;

    const applyVisualState = () => {
      const ring = ringRef.current;
      const dot = dotRef.current;
      const labelEl = labelRef.current;
      if (!ring || !dot) return;

      const opacity = isVisible ? "1" : "0";
      ring.style.opacity = opacity;
      dot.style.opacity = opacity;

      const ringScale = isPressed ? 0.86 : activeLabel ? 1.85 : isHovering ? 1.48 : 1;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${ringScale})`;
      ring.dataset.active = isHovering || Boolean(activeLabel) ? "true" : "false";

      const dotScale = isPressed ? 1.45 : isHovering ? 0.55 : 1;
      dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%) scale(${dotScale})`;

      if (labelEl) {
        labelEl.textContent = activeLabel;
        labelEl.style.opacity = activeLabel ? "1" : "0";
      }
    };

    const tick = () => {
      const dx = targetX - ringX;
      const dy = targetY - ringY;
      ringX += dx * 0.22;
      ringY += dy * 0.22;
      applyVisualState();
      if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ringX = targetX;
        ringY = targetY;
        applyVisualState();
        rafId = 0;
      }
    };

    const ensureLoop = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
      if (!isVisible) {
        ringX = targetX;
        ringY = targetY;
      }
      isVisible = true;

      const hit = (event.target as Element | null)?.closest(INTERACTIVE_SELECTOR);
      isHovering = Boolean(hit);
      activeLabel = hit?.getAttribute("data-cursor-label") ?? "";
      ensureLoop();
    };

    const handlePointerDown = () => {
      isPressed = true;
      ensureLoop();
    };

    const handlePointerUp = () => {
      isPressed = false;
      ensureLoop();
    };

    const handleMouseLeave = () => {
      isVisible = false;
      isHovering = false;
      activeLabel = "";
      applyVisualState();
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100] overflow-hidden select-none"
    >
      {/* Trailing Prismatic Halo Reticle (no per-frame backdrop blur for crisp 60 FPS) */}
      <div
        ref={ringRef}
        data-active="false"
        className="fixed top-0 left-0 flex h-9 w-9 items-center justify-center rounded-full border border-graphite/25 bg-white/18 transition-[border-color,background-color,box-shadow,opacity] duration-200 will-change-transform data-[active=true]:border-amber-500/80 data-[active=true]:bg-amber-400/12 data-[active=true]:shadow-[0_0_24px_rgba(245,158,11,0.34),0_0_14px_rgba(168,85,247,0.22)]"
        style={{ opacity: 0, transform: "translate3d(-120px, -120px, 0)" }}
      >
        <span
          ref={labelRef}
          className="font-mono text-[6px] font-bold uppercase tracking-[0.14em] text-graphite opacity-0 transition-opacity duration-150"
        />
      </div>

      {/* Precision Solar Center Dot */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 h-2 w-2 rounded-full bg-gradient-to-br from-[#F59E0B] via-[#A855F7] to-[#38BDF8] shadow-[0_0_10px_rgba(217,119,6,0.65)] transition-opacity duration-150 will-change-transform"
        style={{ opacity: 0, transform: "translate3d(-120px, -120px, 0)" }}
      />
    </div>
  );
}
