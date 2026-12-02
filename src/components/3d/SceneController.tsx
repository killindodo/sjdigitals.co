"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";
import { CardFan } from "./CardFan";
import { GbpPin } from "./GbpPin";
import { Monitor } from "./Monitor";
import { NfcCard } from "./NfcCard";

interface StagePoseTarget {
  group: THREE.Group | null;
  weight: number;
  x: number;
  y: number;
  z: number;
  scale: number;
  rotX: number;
  rotY: number;
  rotZ: number;
}

function computeChapterPlateau(chapterFloat: number, index: number): number {
  const dist = Math.abs(chapterFloat - index);
  if (dist <= 0.28) return 1;
  if (dist >= 0.56) return 0;
  const t = (dist - 0.28) / 0.28;
  return 1 - t * t * (3 - 2 * t);
}

function applyStagePose(pose: StagePoseTarget, dt: number): void {
  const { group, weight, x, y, z, scale, rotX, rotY, rotZ } = pose;
  if (!group) return;

  if (weight <= 0.01) {
    group.visible = false;
    return;
  }

  const enterSlideY = (1 - weight) * -0.42;
  const enterTurnY = (1 - weight) * 0.34;
  const targetScale = Math.max(0.001, scale * weight);

  if (!group.visible) {
    // Snap X/Y/rotation on wake so actors never fly across the left HUD column
    group.position.set(x, y + enterSlideY, z);
    group.rotation.set(rotX, rotY + enterTurnY, rotZ);
    group.scale.setScalar(targetScale);
    group.visible = true;
    return;
  }

  group.position.x = THREE.MathUtils.damp(group.position.x, x, 8, dt);
  group.position.y = THREE.MathUtils.damp(group.position.y, y + enterSlideY, 8, dt);
  group.position.z = THREE.MathUtils.damp(group.position.z, z, 8, dt);

  group.rotation.x = THREE.MathUtils.damp(group.rotation.x, rotX, 7.5, dt);
  group.rotation.y = THREE.MathUtils.damp(group.rotation.y, rotY + enterTurnY, 7.5, dt);
  group.rotation.z = THREE.MathUtils.damp(group.rotation.z, rotZ, 7.5, dt);

  const nextScale = THREE.MathUtils.damp(group.scale.x, targetScale, 8.5, dt);
  group.scale.setScalar(nextScale);
}

export function SceneController() {
  const { scrollStateRef, pointerRef } = useStudioRuntime();

  const monitorGroupRef = useRef<THREE.Group>(null);
  const nfcGroupRef = useRef<THREE.Group>(null);
  const gbpGroupRef = useRef<THREE.Group>(null);
  const fanGroupRef = useRef<THREE.Group>(null);

  const nfcWaveStrengthRef = useRef(0.18);

  const animRef = useRef({
    ch0: 0,
    nfc: 1,
    ch2: 0,
    ch3: 0,
    heroBlend: 1,
    pointerX: 0,
    pointerY: 0,
  });

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const { size, camera } = state;
    const isMobile = size.width < 768;

    // 1. Responsive camera FOV + distance framing
    const perspCam = camera as THREE.PerspectiveCamera;
    const targetFov = isMobile ? 48 : 38;
    const targetCamZ = isMobile ? 7.35 : 6.2;
    const targetCamY = isMobile ? 0.12 : 0.15;

    perspCam.position.z = THREE.MathUtils.damp(perspCam.position.z, targetCamZ, 6, dt);
    perspCam.position.y = THREE.MathUtils.damp(perspCam.position.y, targetCamY, 6, dt);

    if (typeof perspCam.fov === "number") {
      const prevFov = perspCam.fov;
      const nextFov = THREE.MathUtils.damp(prevFov, targetFov, 6, dt);
      if (Math.abs(nextFov - prevFov) > 0.005) {
        perspCam.fov = nextFov;
        perspCam.updateProjectionMatrix();
      }
    }

    // Live world-space viewport width at z = 0
    const camDist = Math.max(1, Math.abs(perspCam.position.z));
    const vHeight =
      2 * Math.tan(THREE.MathUtils.degToRad((perspCam.fov || 38) * 0.5)) * camDist;
    const vWidth = vHeight * (size.width / Math.max(1, size.height));

    // 2. Read scroll & pointer refs cleanly (ZERO useState inside useFrame)
    const scroll = scrollStateRef.current;
    const pointer = pointerRef.current;

    const postExit = 1 - THREE.MathUtils.clamp(scroll.postShowcaseWeight, 0, 1);
    const heroTarget = THREE.MathUtils.clamp(scroll.heroWeight, 0, 1) * postExit;
    const showcaseTarget =
      THREE.MathUtils.clamp(scroll.showcaseWeight, 0, 1) * postExit;
    const chapterFloat = THREE.MathUtils.clamp(scroll.chapterFloat, 0, 3);

    const ch0Target = showcaseTarget * computeChapterPlateau(chapterFloat, 0);
    const ch1Target = showcaseTarget * computeChapterPlateau(chapterFloat, 1);
    const ch2Target = showcaseTarget * computeChapterPlateau(chapterFloat, 2);
    const ch3Target = showcaseTarget * computeChapterPlateau(chapterFloat, 3);

    const nfcTarget = Math.min(1, heroTarget + ch1Target);
    const targetHeroBlend =
      heroTarget + ch1Target > 0.001
        ? heroTarget / (heroTarget + ch1Target)
        : 0;

    const anim = animRef.current;
    anim.ch0 = THREE.MathUtils.damp(anim.ch0, ch0Target, 7.5, dt);
    anim.nfc = THREE.MathUtils.damp(anim.nfc, nfcTarget, 7.5, dt);
    anim.ch2 = THREE.MathUtils.damp(anim.ch2, ch2Target, 7.5, dt);
    anim.ch3 = THREE.MathUtils.damp(anim.ch3, ch3Target, 7.5, dt);
    anim.heroBlend = THREE.MathUtils.damp(anim.heroBlend, targetHeroBlend, 6.5, dt);

    const rawPx = pointer.active ? THREE.MathUtils.clamp(pointer.x, -1, 1) : 0;
    const rawPy = pointer.active ? THREE.MathUtils.clamp(pointer.y, -1, 1) : 0;
    anim.pointerX = THREE.MathUtils.damp(anim.pointerX, rawPx, 5.5, dt);
    anim.pointerY = THREE.MathUtils.damp(anim.pointerY, rawPy, 5.5, dt);

    // Clean chamfered card in Hero; vibrant prismatic tap waves in Chapter 1
    const waveTarget = THREE.MathUtils.clamp(ch1Target * 1.0, 0, 1);
    nfcWaveStrengthRef.current = THREE.MathUtils.damp(
      nfcWaveStrengthRef.current,
      waveTarget,
      6,
      dt,
    );

    // 3. Responsive desktop (right half) vs mobile (upper 45% centered) coordinates
    const desktopX = THREE.MathUtils.clamp(vWidth * 0.245, 1.32, 1.82);
    const desktopScale = THREE.MathUtils.clamp(vWidth / 6.7, 0.7, 1.02);

    const mobileY = 0.94;
    const mobileScale = THREE.MathUtils.clamp(vWidth / 3.85, 0.54, 0.78);

    const baseX = isMobile ? 0 : desktopX;
    const idleFloat = Math.sin(t * 1.15) * 0.045;

    // Chapter 0: Workstation Monitor + QR Menu Stand
    applyStagePose(
      {
        group: monitorGroupRef.current,
        weight: anim.ch0,
        x: baseX,
        y: (isMobile ? mobileY + 0.02 : -0.02) + idleFloat,
        z: 0,
        scale: isMobile ? 0.84 * mobileScale : 0.86 * desktopScale,
        rotX: 0.05 - anim.pointerY * 0.12,
        rotY: -0.2 + anim.pointerX * 0.22 + Math.sin(t * 0.45) * 0.07,
        rotZ: 0,
      },
      dt,
    );

    // Hero & Chapter 1: CR80 NFC Smart Card
    const nfcScaleDesktop = THREE.MathUtils.lerp(1.1, 1.06, anim.heroBlend);
    const nfcMobileY = THREE.MathUtils.lerp(mobileY, 1.18, anim.heroBlend);
    applyStagePose(
      {
        group: nfcGroupRef.current,
        weight: anim.nfc,
        x: baseX,
        y: (isMobile ? nfcMobileY : 0.05) + idleFloat,
        z: 0.08,
        scale: isMobile ? 1.0 * mobileScale : nfcScaleDesktop * desktopScale,
        rotX: 0.08 - anim.pointerY * 0.26 + Math.cos(t * 0.8) * 0.04,
        rotY:
          -0.24 +
          anim.pointerX * 0.42 +
          Math.sin(t * 0.55) * (0.14 - anim.heroBlend * 0.05),
        rotZ: anim.pointerX * -0.05,
      },
      dt,
    );

    // Chapter 2: Architectural Map Pin + 4:3 GBP Card
    applyStagePose(
      {
        group: gbpGroupRef.current,
        weight: anim.ch2,
        x: isMobile ? 0 : baseX - 0.02,
        y: (isMobile ? mobileY : 0.02) + idleFloat,
        z: 0,
        scale: isMobile ? 0.92 * mobileScale : 0.94 * desktopScale,
        rotX: 0.04 - anim.pointerY * 0.14,
        rotY: -0.14 + anim.pointerX * 0.24 + Math.sin(t * 0.48) * 0.08,
        rotZ: 0,
      },
      dt,
    );

    // Chapter 3: Layered 3-Card Fan + 9:16 Wedding Invite
    applyStagePose(
      {
        group: fanGroupRef.current,
        weight: anim.ch3,
        x: baseX,
        y: (isMobile ? mobileY - 0.02 : 0.02) + idleFloat,
        z: 0,
        scale: isMobile ? 0.88 * mobileScale : 0.94 * desktopScale,
        rotX: 0.04 - anim.pointerY * 0.14,
        rotY: -0.10 + anim.pointerX * 0.24 + Math.sin(t * 0.5) * 0.07,
        rotZ: 0,
      },
      dt,
    );
  });

  return (
    <group>
      <group ref={monitorGroupRef} visible={false}>
        <Monitor />
      </group>
      <group ref={nfcGroupRef} visible>
        <NfcCard waveStrengthRef={nfcWaveStrengthRef} />
      </group>
      <group ref={gbpGroupRef} visible={false}>
        <GbpPin />
      </group>
      <group ref={fanGroupRef} visible={false}>
        <CardFan />
      </group>
    </group>
  );
}
