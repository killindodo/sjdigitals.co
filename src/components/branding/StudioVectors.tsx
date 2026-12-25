"use client";

import type { CSSProperties } from "react";
import { motion } from "framer-motion";

interface SpatialReticleProps {
  className?: string;
}

/**
 * Calibrated geometric orbital reticle rendered in pure vector SVG.
 * Uses currentColor hairlines so it harmonizes with the Pearl × Graphite canvas.
 */
export function SpatialReticle({ className = "" }: SpatialReticleProps) {
  return (
    <svg
      viewBox="0 0 800 260"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <ellipse
        cx="400"
        cy="134"
        rx="376"
        ry="92"
        stroke="currentColor"
        strokeOpacity="0.14"
        strokeWidth="1"
        strokeDasharray="4 6"
      />
      <ellipse
        cx="400"
        cy="134"
        rx="288"
        ry="68"
        stroke="currentColor"
        strokeOpacity="0.10"
        strokeWidth="1"
      />
      <line
        x1="12"
        y1="134"
        x2="788"
        y2="134"
        stroke="currentColor"
        strokeOpacity="0.08"
        strokeWidth="1"
      />
      <line
        x1="400"
        y1="16"
        x2="400"
        y2="248"
        stroke="currentColor"
        strokeOpacity="0.08"
        strokeWidth="1"
      />
      {/* Cardinal calibration ticks */}
      <circle cx="400" cy="42" r="2.5" fill="currentColor" fillOpacity="0.24" />
      <circle cx="400" cy="226" r="3" fill="#D97706" fillOpacity="0.65" />
      <circle cx="24" cy="134" r="2.5" fill="currentColor" fillOpacity="0.22" />
      <circle cx="776" cy="134" r="2.5" fill="currentColor" fillOpacity="0.22" />
      {/* Corner drafting brackets */}
      <path
        d="M8 28V12C8 9.8 9.8 8 12 8H28M792 28V12C792 9.8 790.2 8 788 8H772M8 232V248C8 250.2 9.8 252 12 252H28M792 232V248C792 250.2 790.2 252 788 252H772"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface StudioBorderBeamProps {
  size?: number;
  duration?: number;
  borderWidth?: number;
  colorFrom?: string;
  colorTo?: string;
  className?: string;
}

/**
 * Perimeter light trace adapted from Magic UI's BorderBeam registry item
 * onto already-installed framer-motion, tuned to Pearl × Graphite × Prismatic.
 */
export function StudioBorderBeam({
  size = 110,
  duration = 9,
  borderWidth = 1.5,
  colorFrom = "#38BDF8",
  colorTo = "#D97706",
  className = "",
}: StudioBorderBeamProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit] border-[length:var(--beam-w)] border-transparent [mask-image:linear-gradient(transparent,transparent),linear-gradient(#000,#000)] [mask-composite:intersect] [mask-clip:padding-box,border-box]"
      style={{ "--beam-w": `${borderWidth}px` } as CSSProperties}
    >
      <motion.div
        className={`absolute aspect-square motion-reduce:hidden ${className}`}
        style={{
          width: size,
          offsetPath: `rect(0 auto auto 0 round ${size}px)`,
          background: `linear-gradient(to left, ${colorFrom}, ${colorTo}, transparent)`,
        }}
        initial={{ offsetDistance: "0%" }}
        animate={{ offsetDistance: ["0%", "100%"] }}
        transition={{
          repeat: Infinity,
          ease: "linear",
          duration,
        }}
      />
    </div>
  );
}
