import type { SVGProps } from "react";

export interface SunEmblemMarkProps extends Omit<SVGProps<SVGSVGElement>, "width" | "height"> {
  size?: number;
}

/**
 * Geometric SVG sun emblem micro-mark in Graphite (#111318) and Solar Gold (#D97706).
 * Intended strictly as a refined navigation and footer emblem mark.
 */
export function SunEmblemMark({
  size = 24,
  className,
  ...props
}: SunEmblemMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {/* Cardinal precision rays (Graphite) */}
      <path
        d="M14 2.5V6.2M14 21.8V25.5M2.5 14H6.2M21.8 14H25.5"
        stroke="#111318"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      {/* Diagonal solar rays (Solar Gold) */}
      <path
        d="M5.87 5.87L8.49 8.49M19.51 19.51L22.13 22.13M22.13 5.87L19.51 8.49M8.49 19.51L5.87 22.13"
        stroke="#D97706"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      {/* Architectural solar bezel */}
      <circle
        cx="14"
        cy="14"
        r="5.5"
        stroke="#111318"
        strokeWidth="1.65"
      />
      {/* Solar Gold core */}
      <circle cx="14" cy="14" r="2.75" fill="#D97706" />
    </svg>
  );
}
