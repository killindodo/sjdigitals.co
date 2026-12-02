"use client";

import { useEffect, useRef, useState } from "react";
import { ContactShadows } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";
import { NfcCard } from "./NfcCard";
import { ShowroomTurntable } from "./ShowroomTurntable";

export function SceneController() {
  const { scrollStateRef, pointerRef, isGpuPaused } = useStudioRuntime();

  const heroGroupRef = useRef<THREE.Group>(null);
  const heroShadowRef = useRef<THREE.Group>(null);
  const turntableStageRef = useRef<THREE.Group>(null);

  const heroWaveStrengthRef = useRef(0);
  const turntableWaveStrengthRef = useRef(0);
  const chapterFloatRef = useRef(0);
  const showcaseWeightRef = useRef(0);
  const pointerXRef = useRef(0);
  const pointerYRef = useRef(0);

  const [isMobileStage, setIsMobileStage] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobileStage(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const animRef = useRef({
    heroWeight: 1,
    showcaseWeight: 0,
    pointerX: 0,
    pointerY: 0,
  });

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const { size, camera } = state;
    const isMobile = size.width < 768;

    const scroll = scrollStateRef.current;
    const pointer = pointerRef.current;

    const postExit = 1 - THREE.MathUtils.clamp(scroll.postShowcaseWeight, 0, 1);
    const heroTarget = THREE.MathUtils.clamp(scroll.heroWeight, 0, 1) * postExit;
    const showcaseTarget =
      THREE.MathUtils.clamp(scroll.showcaseWeight, 0, 1) * postExit;
    chapterFloatRef.current = THREE.MathUtils.clamp(scroll.chapterFloat, 0, 4);

    const anim = animRef.current;
    anim.heroWeight = THREE.MathUtils.damp(anim.heroWeight, heroTarget, 11, dt);
    anim.showcaseWeight = THREE.MathUtils.damp(
      anim.showcaseWeight,
      showcaseTarget,
      10,
      dt,
    );
    showcaseWeightRef.current = anim.showcaseWeight;

    const rawPx = pointer.active ? THREE.MathUtils.clamp(pointer.x, -1, 1) : 0;
    const rawPy = pointer.active ? THREE.MathUtils.clamp(pointer.y, -1, 1) : 0;
    anim.pointerX = THREE.MathUtils.damp(anim.pointerX, rawPx, 5.5, dt);
    anim.pointerY = THREE.MathUtils.damp(anim.pointerY, rawPy, 5.5, dt);
    pointerXRef.current = anim.pointerX;
    pointerYRef.current = anim.pointerY;

    // 1. Responsive Camera Framing (slightly wider in showcase so adjacent turntable pedestals stay visible)
    const perspCam = camera as THREE.PerspectiveCamera;
    const targetFov = isMobile ? 48 : 38;
    const targetCamZ = isMobile
      ? THREE.MathUtils.lerp(7.35, 8.4, anim.showcaseWeight)
      : THREE.MathUtils.lerp(6.2, 6.85, anim.showcaseWeight);
    const targetCamY = isMobile ? 0.12 : 0.15;

    perspCam.position.z = THREE.MathUtils.damp(
      perspCam.position.z,
      targetCamZ,
      6,
      dt,
    );
    perspCam.position.y = THREE.MathUtils.damp(
      perspCam.position.y,
      targetCamY,
      6,
      dt,
    );

    if (typeof perspCam.fov === "number") {
      const prevFov = perspCam.fov;
      const nextFov = THREE.MathUtils.damp(prevFov, targetFov, 6, dt);
      if (Math.abs(nextFov - prevFov) > 0.005) {
        perspCam.fov = nextFov;
        perspCam.updateProjectionMatrix();
      }
    }

    const camDist = Math.max(1, Math.abs(perspCam.position.z));
    const vHeight =
      2 * Math.tan(THREE.MathUtils.degToRad((perspCam.fov || 38) * 0.5)) * camDist;
    const vWidth = vHeight * (size.width / Math.max(1, size.height));

    // 2. Hero Interactive NFC Card (Right half desktop, upper stage mobile)
    const heroGroup = heroGroupRef.current;
    if (heroGroup) {
      if (anim.heroWeight <= 0.04) {
        heroGroup.visible = false;
      } else {
        const heroDesktopX = THREE.MathUtils.clamp(vWidth * 0.245, 1.32, 1.82);
        const heroDesktopScale = THREE.MathUtils.clamp(vWidth / 6.7, 0.7, 1.02);
        const heroMobileScale = THREE.MathUtils.clamp(vWidth / 3.85, 0.54, 0.78);
        const targetHeroScale =
          (isMobile ? 1.0 * heroMobileScale : 1.08 * heroDesktopScale) *
          anim.heroWeight;
        const idleFloat = Math.sin(t * 1.15) * 0.045;
        const exitShiftY = (1 - anim.heroWeight) * -0.36;

        heroGroup.position.set(
          isMobile ? 0 : heroDesktopX,
          (isMobile ? 1.18 : 0.05) + idleFloat + exitShiftY,
          0.08,
        );
        heroGroup.rotation.set(
          0.08 - anim.pointerY * 0.26 + Math.cos(t * 0.8) * 0.04,
          -0.24 + anim.pointerX * 0.42 + Math.sin(t * 0.55) * 0.09,
          anim.pointerX * -0.05,
        );
        heroGroup.scale.setScalar(Math.max(0.001, targetHeroScale));
        heroGroup.visible = true;
      }
    }
    heroWaveStrengthRef.current = 0;

    if (heroShadowRef.current) {
      heroShadowRef.current.visible = anim.heroWeight > 0.15;
    }

    // 3. Showroom 5-Pedestal Circular Turntable (Centered horizontally in upper ~58% of viewport)
    const stageGroup = turntableStageRef.current;
    if (stageGroup) {
      if (anim.showcaseWeight <= 0.01) {
        stageGroup.visible = false;
      } else {
        const stageScaleBase = isMobile
          ? THREE.MathUtils.clamp(vWidth / 4.45, 0.56, 0.78)
          : THREE.MathUtils.clamp(vWidth / 8.0, 0.76, 1.02);
        const enterLiftY = (1 - anim.showcaseWeight) * -0.45;
        const stageY = (isMobile ? 1.04 : 0.62) + enterLiftY;
        const scale = Math.max(0.001, stageScaleBase * anim.showcaseWeight);

        stageGroup.position.set(0, stageY, 0);
        stageGroup.rotation.set(isMobile ? 0.08 : 0.1, 0, 0);
        stageGroup.scale.setScalar(scale);
        stageGroup.visible = true;
      }
    }
  });

  return (
    <group>
      {/* Hero Interactive NFC Card */}
      <group ref={heroGroupRef} visible>
        <NfcCard waveStrengthRef={heroWaveStrengthRef} />
      </group>

      {/* Hero-only floor shadow so Showroom Spec Plate stays spotless */}
      <group ref={heroShadowRef} visible>
        <ContactShadows
          position={[0, -1.65, 0]}
          opacity={0.32}
          scale={11}
          blur={2.4}
          far={4.5}
          frames={isGpuPaused ? 0 : undefined}
          resolution={256}
          color="#111318"
        />
      </group>

      {/* 5-Pedestal Futuristic Showroom Turntable */}
      <group ref={turntableStageRef} visible={false}>
        <ShowroomTurntable
          chapterFloatRef={chapterFloatRef}
          showcaseWeightRef={showcaseWeightRef}
          pointerXRef={pointerXRef}
          pointerYRef={pointerYRef}
          nfcWaveStrengthRef={turntableWaveStrengthRef}
          isMobile={isMobileStage}
        />
      </group>
    </group>
  );
}
