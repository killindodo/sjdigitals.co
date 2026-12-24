"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { motion } from "framer-motion";

export interface SpatialReelItem {
  readonly id: string;
  readonly node: ReactNode;
}

interface SpatialReelStageProps {
  items: readonly SpatialReelItem[];
  reducedMotion: boolean;
}

function SpatialTiltFrame({
  children,
  baseRotateY,
  isFocused,
  isDimmed,
  onFocus,
  reducedMotion,
}: {
  children: ReactNode;
  baseRotateY: number;
  isFocused: boolean;
  isDimmed: boolean;
  onFocus: () => void;
  reducedMotion: boolean;
}) {
  const frameRef = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    frameRef.current.style.setProperty("--reel-ry", `${(nx * 6).toFixed(2)}deg`);
    frameRef.current.style.setProperty("--reel-rx", `${(-ny * 5).toFixed(2)}deg`);
    frameRef.current.style.setProperty("--reel-mx", `${((nx + 0.5) * 100).toFixed(1)}%`);
    frameRef.current.style.setProperty("--reel-my", `${((ny + 0.5) * 100).toFixed(1)}%`);
  };

  const handlePointerLeave = () => {
    if (!frameRef.current) return;
    frameRef.current.style.setProperty("--reel-ry", "0deg");
    frameRef.current.style.setProperty("--reel-rx", "0deg");
    frameRef.current.style.setProperty("--reel-mx", "50%");
    frameRef.current.style.setProperty("--reel-my", "35%");
  };

  const targetRotateY = reducedMotion ? 0 : isFocused ? 0 : baseRotateY;
  const targetScale = reducedMotion ? 1 : isFocused ? 1.012 : isDimmed ? 0.968 : 1;

  return (
    <motion.div
      ref={frameRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerEnter={onFocus}
      onFocusCapture={onFocus}
      animate={{
        rotateY: targetRotateY,
        scale: targetScale,
        opacity: isDimmed ? 0.88 : 1,
      }}
      transition={
        reducedMotion
          ? { duration: 0.01 }
          : { type: "spring", stiffness: 220, damping: 24, mass: 0.85 }
      }
      style={{
        transformStyle: "preserve-3d",
      }}
      className="relative group will-change-transform"
    >
      {/* Inner CSS pointer-tilt plane (zero React re-renders on pointermove) */}
      <div
        className="relative rounded-3xl transition-transform duration-200 ease-out"
        style={{
          transform: reducedMotion
            ? undefined
            : "perspective(1200px) rotateX(var(--reel-rx, 0deg)) rotateY(var(--reel-ry, 0deg))",
        }}
      >
        {/* Crisp radial specular sheen following pointer (zero CSS blur cost) */}
        {!reducedMotion ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 rounded-3xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              background:
                "radial-gradient(360px circle at var(--reel-mx, 50%) var(--reel-my, 35%), rgba(255,255,255,0.22), rgba(56,189,248,0.06) 42%, transparent 72%)",
            }}
          />
        ) : null}

        <div className="relative z-10">{children}</div>

        {/* Grounded spatial floor reflection ellipse (radial gradient only, zero blur filter) */}
        <div
          aria-hidden="true"
          className="pointer-events-none mx-auto mt-3 h-4 w-[76%] rounded-full opacity-55 transition-opacity duration-300 group-hover:opacity-80"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(17,19,24,0.22) 0%, rgba(17,19,24,0.04) 55%, transparent 78%)",
          }}
        />
      </div>
    </motion.div>
  );
}

/**
 * Dual-angled VisionOS-style spatial stage for studio motion reels.
 * GPU-friendly: pure CSS perspective + transform + feathered radial sheen (zero WebGL / blur-3xl).
 */
export function SpatialReelStage({ items, reducedMotion }: SpatialReelStageProps) {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const isDual = items.length === 2;

  return (
    <div
      className="relative"
      style={{ perspective: "1500px" }}
      onPointerLeave={() => setFocusedId(null)}
    >
      {/* Subtle spatial horizon floor arc */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[4%] -bottom-2 h-24 rounded-[50%] border border-white/55 opacity-70"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(56,189,248,0.12) 0%, rgba(168,85,247,0.08) 38%, transparent 72%)",
        }}
      />

      <div
        className={`relative grid grid-cols-1 gap-6 ${
          isDual ? "lg:grid-cols-2 lg:gap-8" : "max-w-3xl mx-auto"
        }`}
      >
        {items.map((item, index) => {
          const baseRotateY = isDual ? (index === 0 ? 4.5 : -4.5) : 0;
          const isFocused = focusedId === item.id;
          const isDimmed = focusedId !== null && focusedId !== item.id;
          return (
            <SpatialTiltFrame
              key={item.id}
              baseRotateY={baseRotateY}
              isFocused={isFocused}
              isDimmed={isDimmed}
              onFocus={() => setFocusedId(item.id)}
              reducedMotion={reducedMotion}
            >
              {item.node}
            </SpatialTiltFrame>
          );
        })}
      </div>
    </div>
  );
}
