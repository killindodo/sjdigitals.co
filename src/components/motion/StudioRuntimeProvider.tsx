"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type MutableRefObject,
  type ReactNode,
} from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

import type { ProductFamilyId } from "@/data/services";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export interface StudioScrollState {
  globalProgress: number;
  heroWeight: number;
  showcaseWeight: number;
  chapterFloat: number;
  activeChapter: number;
  chapterProgress: number;
  postShowcaseWeight: number;
}

export interface StudioPointerState {
  x: number;
  y: number;
  active: boolean;
}

export interface ServicePreselectPayload {
  readonly familyId: ProductFamilyId;
  readonly tierId?: string;
}

export interface StudioRuntimeContextValue {
  scrollStateRef: MutableRefObject<StudioScrollState>;
  pointerRef: MutableRefObject<StudioPointerState>;
  isGpuPaused: boolean;
  reducedMotion: boolean;
  openedServiceInfo: ProductFamilyId | null;
  setGpuPaused: (sourceId: string, paused: boolean) => void;
  setScrollLocked: (locked: boolean) => void;
  scrollToTarget: (target: string | number, options?: { duration?: number }) => void;
  openServiceInfo: (familyId: ProductFamilyId) => void;
  closeServiceInfo: () => void;
  requestServicePreselect: (familyId: ProductFamilyId, tierId?: string) => void;
  subscribeServicePreselect: (
    listener: (payload: ServicePreselectPayload) => void,
  ) => () => void;
}

const DEFAULT_SCROLL_STATE: StudioScrollState = {
  globalProgress: 0,
  heroWeight: 1,
  showcaseWeight: 0,
  chapterFloat: 0,
  activeChapter: 0,
  chapterProgress: 0,
  postShowcaseWeight: 0,
};

const StudioRuntimeContext = createContext<StudioRuntimeContextValue | null>(null);

function subscribeReducedMotion(callback: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) {
    return () => {};
  }
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getServerReducedMotionSnapshot(): boolean {
  return false;
}

export function StudioRuntimeProvider({ children }: { children: ReactNode }) {
  const scrollStateRef = useRef<StudioScrollState>({ ...DEFAULT_SCROLL_STATE });
  const pointerRef = useRef<StudioPointerState>({ x: 0, y: 0, active: false });
  const lenisRef = useRef<Lenis | null>(null);
  const pauseReasonsRef = useRef<Set<string>>(new Set());
  const scrollLockCountRef = useRef(0);

  const [isGpuPaused, setIsGpuPaused] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotionSnapshot,
  );
  const [openedServiceInfo, setOpenedServiceInfo] = useState<ProductFamilyId | null>(
    null,
  );
  const preselectListenersRef = useRef<Set<(payload: ServicePreselectPayload) => void>>(
    new Set(),
  );

  const syncGpuPausedState = useCallback(() => {
    const nextPaused = pauseReasonsRef.current.size > 0;
    setIsGpuPaused((prev) => (prev === nextPaused ? prev : nextPaused));
  }, []);

  const setGpuPaused = useCallback(
    (sourceId: string, paused: boolean) => {
      const reasons = pauseReasonsRef.current;
      const had = reasons.has(sourceId);
      if (paused && !had) {
        reasons.add(sourceId);
        syncGpuPausedState();
      } else if (!paused && had) {
        reasons.delete(sourceId);
        syncGpuPausedState();
      }
    },
    [syncGpuPausedState],
  );

  // Pause WebGL automatically when tab is hidden
  useEffect(() => {
    const handleVisibility = () => {
      setGpuPaused("document-hidden", document.hidden);
    };
    handleVisibility();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [setGpuPaused]);

  // Passive window pointer tracking -> mutable ref only (zero React re-renders)
  useEffect(() => {
    if (reducedMotion) return;

    const onPointerMove = (e: PointerEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      pointerRef.current.x = (e.clientX / w) * 2 - 1;
      pointerRef.current.y = -((e.clientY / h) * 2 - 1);
      pointerRef.current.active = true;
    };

    const onPointerLeave = () => {
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
      pointerRef.current.active = false;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [reducedMotion]);

  // Single gsap.ticker loop driving Lenis (autoRaf: false) + ScrollTrigger.update()
  useGSAP(() => {
    if (typeof window === "undefined") return;

    const lenis = new Lenis({
      autoRaf: false,
      lerp: reducedMotion ? 1 : 0.085,
      smoothWheel: !reducedMotion,
      touchMultiplier: 1.4,
    });
    lenisRef.current = lenis;

    const onLenisScroll = () => {
      ScrollTrigger.update();
    };
    lenis.on("scroll", onLenisScroll);

    const tick = (timeSeconds: number) => {
      lenis.raf(timeSeconds * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const globalTrigger = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        scrollStateRef.current.globalProgress = self.progress;
      },
    });

    ScrollTrigger.refresh();

    return () => {
      globalTrigger.kill();
      gsap.ticker.remove(tick);
      lenis.off("scroll", onLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  const scrollToTarget = useCallback(
    (target: string | number, options?: { duration?: number }) => {
      const duration = options?.duration ?? 1.05;
      const lenis = lenisRef.current;
      if (lenis && !reducedMotion) {
        lenis.scrollTo(target, { duration });
        return;
      }

      if (typeof target === "number") {
        window.scrollTo({ top: target, behavior: reducedMotion ? "auto" : "smooth" });
        return;
      }

      const el = document.querySelector(target);
      if (el) {
        el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
      }
    },
    [reducedMotion],
  );

  const openServiceInfo = useCallback((familyId: ProductFamilyId) => {
    setOpenedServiceInfo(familyId);
  }, []);

  const closeServiceInfo = useCallback(() => {
    setOpenedServiceInfo(null);
  }, []);

  const requestServicePreselect = useCallback(
    (familyId: ProductFamilyId, tierId?: string) => {
      for (const listener of preselectListenersRef.current) {
        listener({ familyId, tierId });
      }
    },
    [],
  );

  const subscribeServicePreselect = useCallback(
    (listener: (payload: ServicePreselectPayload) => void) => {
      preselectListenersRef.current.add(listener);
      return () => {
        preselectListenersRef.current.delete(listener);
      };
    },
    [],
  );

  const setScrollLocked = useCallback((locked: boolean) => {
    const lenis = lenisRef.current;
    if (locked) {
      scrollLockCountRef.current += 1;
      if (scrollLockCountRef.current === 1) {
        lenis?.stop();
        if (typeof document !== "undefined") {
          document.documentElement.style.overflow = "hidden";
        }
      }
      return;
    }

    scrollLockCountRef.current = Math.max(0, scrollLockCountRef.current - 1);
    if (scrollLockCountRef.current === 0) {
      lenis?.start();
      if (typeof document !== "undefined") {
        document.documentElement.style.overflow = "";
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      if (typeof document !== "undefined") {
        document.documentElement.style.overflow = "";
      }
    };
  }, []);

  const contextValue = useMemo<StudioRuntimeContextValue>(
    () => ({
      scrollStateRef,
      pointerRef,
      isGpuPaused,
      reducedMotion,
      openedServiceInfo,
      setGpuPaused,
      setScrollLocked,
      scrollToTarget,
      openServiceInfo,
      closeServiceInfo,
      requestServicePreselect,
      subscribeServicePreselect,
    }),
    [
      isGpuPaused,
      reducedMotion,
      openedServiceInfo,
      setGpuPaused,
      setScrollLocked,
      scrollToTarget,
      openServiceInfo,
      closeServiceInfo,
      requestServicePreselect,
      subscribeServicePreselect,
    ],
  );

  return (
    <StudioRuntimeContext.Provider value={contextValue}>
      {children}
    </StudioRuntimeContext.Provider>
  );
}

export function useStudioRuntime(): StudioRuntimeContextValue {
  const ctx = useContext(StudioRuntimeContext);
  if (!ctx) {
    throw new Error("useStudioRuntime must be used inside StudioRuntimeProvider");
  }
  return ctx;
}
