"use client";

import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";

function StaticAtmosphere() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] overflow-hidden"
    >
      <div className="absolute -top-24 -left-24 h-[52vh] w-[52vw] rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.22)_0%,rgba(56,189,248,0)_68%)]" />
      <div className="absolute -bottom-24 -right-24 h-[55vh] w-[55vw] rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.2)_0%,rgba(245,158,11,0)_68%)]" />
      <div className="absolute top-[22%] left-[-15%] h-[220px] w-[130%] bg-gradient-to-r from-transparent via-white/25 to-transparent opacity-25" />
    </div>
  );
}

function AnimatedAtmosphere() {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    mass: 0.4,
  });

  const cyanParallaxY = useTransform(smoothProgress, [0, 1], ["-6%", "28%"]);
  const amberParallaxY = useTransform(smoothProgress, [0, 1], ["8%", "-24%"]);
  const ribbonRotate = useTransform(smoothProgress, [0, 1], [-8, 12]);
  const ribbonOpacity = useTransform(
    smoothProgress,
    [0, 0.2, 0.55, 0.9, 1],
    [0.32, 0.48, 0.42, 0.46, 0.3],
  );

  return (
    <>
      {/* Top Scroll Progress Light Hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 inset-x-0 z-50 h-[2.5px] bg-transparent"
      >
        <motion.div
          className="h-full w-full origin-left bg-gradient-to-r from-[#38BDF8] via-[#A855F7] to-[#F59E0B] shadow-[0_0_12px_rgba(245,158,11,0.55)]"
          style={{ scaleX: smoothProgress }}
        />
      </div>

      {/* Fixed Parallax Light Overlays & Specular Veils above background wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[5] overflow-hidden"
      >
        <motion.div
          style={{ y: cyanParallaxY }}
          className="absolute -top-24 -left-24 h-[52vh] w-[52vw] rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.28)_0%,rgba(56,189,248,0)_68%)] animate-aurora-a"
        />

        <motion.div
          style={{ y: amberParallaxY }}
          className="absolute -bottom-24 -right-24 h-[55vh] w-[55vw] rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.24)_0%,rgba(245,158,11,0)_68%)] animate-aurora-b"
        />

        {/* Diagonal frosted prismatic refraction band shifting gently on scroll */}
        <motion.div
          style={{ rotate: ribbonRotate, opacity: ribbonOpacity }}
          className="absolute top-[22%] left-[-15%] h-[220px] w-[130%] bg-gradient-to-r from-transparent via-white/28 to-transparent"
        />
      </div>
    </>
  );
}

export function ScrollAtmosphere() {
  const { reducedMotion } = useStudioRuntime();
  return reducedMotion ? <StaticAtmosphere /> : <AnimatedAtmosphere />;
}
