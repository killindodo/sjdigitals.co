"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ContactShadows } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";
import { NfcCard } from "./NfcCard";
import {
  computePedestalLocalPose,
  ShowroomTurntable,
} from "./ShowroomTurntable";

export function SceneController() {
  const { scrollStateRef, pointerRef } = useStudioRuntime();

  const heroGroupRef = useRef<THREE.Group>(null);
  const heroShadowRef = useRef<THREE.Group>(null);
  const turntableStageRef = useRef<THREE.Group>(null);

  const heroWaveStrengthRef = useRef(0);
  const turntableWaveStrengthRef = useRef(0);
  const chapterFloatRef = useRef(0);
  const showcaseWeightRef = useRef(0);
  const pointerXRef = useRef(0);
  const pointerYRef = useRef(0);
  const turntableRotYOutRef = useRef(0);
  const nfcPedestalVisibleRef = useRef(false);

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

  // Pre-allocated scratch math objects so useFrame generates zero GC churn
  const scratch = useMemo(
    () => ({
      heroPos: new THREE.Vector3(),
      heroEuler: new THREE.Euler(),
      heroQuat: new THREE.Quaternion(),
      dockPos: new THREE.Vector3(),
      dockQuat: new THREE.Quaternion(),
      dockScaleVec: new THREE.Vector3(),
      unitScale: new THREE.Vector3(1, 1, 1),
      stageMat: new THREE.Matrix4(),
      offsetMat: new THREE.Matrix4(),
      turntableMat: new THREE.Matrix4(),
      pedestalMat: new THREE.Matrix4(),
      worldMat: new THREE.Matrix4(),
      stageEuler: new THREE.Euler(),
      turntableEuler: new THREE.Euler(),
      tmpQuat: new THREE.Quaternion(),
      slotPose: {
        position: new THREE.Vector3(),
        euler: new THREE.Euler(),
        scale: 1,
        focus: 0,
      },
    }),
    [],
  );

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

    // 1. Responsive Camera Framing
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

    const stageRadius = isMobile ? 2.6 : 3.4;
    const stageScaleBase = isMobile
      ? THREE.MathUtils.clamp(vWidth / 4.45, 0.56, 0.78)
      : THREE.MathUtils.clamp(vWidth / 8.0, 0.76, 1.02);
    const stageRotX = isMobile ? 0.08 : 0.1;
    const stageEnterLiftY = (1 - anim.showcaseWeight) * -0.45;
    const stageSettledY = isMobile ? 1.04 : 0.62;
    const stageY = stageSettledY + stageEnterLiftY;

    // Compute exact live world transform of Showroom Pedestal #2 (NFC Smart Cards)
    const activeTurntableRotY = turntableRotYOutRef.current;
    const nfcSlotPose = computePedestalLocalPose(
      1,
      stageRadius,
      activeTurntableRotY,
      t,
      anim.pointerX,
      anim.pointerY,
      scratch.slotPose,
    );

    scratch.stageEuler.set(stageRotX, 0, 0);
    scratch.stageMat.compose(
      scratch.dockPos.set(0, stageSettledY, 0),
      scratch.tmpQuat.setFromEuler(scratch.stageEuler),
      scratch.dockScaleVec.setScalar(stageScaleBase),
    );
    scratch.offsetMat.makeTranslation(0, 0, -stageRadius);
    scratch.turntableEuler.set(0, activeTurntableRotY, 0);
    scratch.turntableMat.makeRotationFromEuler(scratch.turntableEuler);
    scratch.pedestalMat.compose(
      nfcSlotPose.position,
      scratch.tmpQuat.setFromEuler(nfcSlotPose.euler),
      scratch.dockScaleVec.setScalar(nfcSlotPose.scale),
    );

    scratch.worldMat
      .multiplyMatrices(scratch.stageMat, scratch.offsetMat)
      .multiply(scratch.turntableMat)
      .multiply(scratch.pedestalMat);

    scratch.worldMat.decompose(
      scratch.dockPos,
      scratch.dockQuat,
      scratch.dockScaleVec,
    );
    const dockUniformScale = scratch.dockScaleVec.x;

    // 2. Hero NFC Card Direct 3D Flight directly into Pedestal #2 Slot
    const heroGroup = heroGroupRef.current;
    const handoffActive = anim.heroWeight > 0.025 && postExit > 0.04;

    if (heroGroup) {
      if (!handoffActive) {
        heroGroup.visible = false;
        nfcPedestalVisibleRef.current = true;
      } else {
        const heroDesktopX = THREE.MathUtils.clamp(vWidth * 0.245, 1.32, 1.82);
        const heroDesktopScale = THREE.MathUtils.clamp(vWidth / 6.7, 0.7, 1.02);
        const heroMobileScale = THREE.MathUtils.clamp(vWidth / 3.85, 0.54, 0.78);
        const heroRestScale = isMobile
          ? 1.0 * heroMobileScale
          : 1.08 * heroDesktopScale;

        const dockProgress = THREE.MathUtils.clamp(1 - anim.heroWeight, 0, 1);
        const dockT = dockProgress * dockProgress * (3 - 2 * dockProgress);
        const idleFloat = Math.sin(t * 1.15) * 0.045 * (1 - dockT);
        const arcLiftY = Math.sin(dockT * Math.PI) * 0.22;

        scratch.heroPos.set(
          isMobile ? 0 : heroDesktopX,
          (isMobile ? 1.18 : 0.05) + idleFloat,
          0.08,
        );
        scratch.heroEuler.set(
          0.08 - anim.pointerY * 0.26 + Math.cos(t * 0.8) * 0.04,
          -0.24 + anim.pointerX * 0.42 + Math.sin(t * 0.55) * 0.09,
          anim.pointerX * -0.05,
        );
        scratch.heroQuat.setFromEuler(scratch.heroEuler);

        heroGroup.position.lerpVectors(scratch.heroPos, scratch.dockPos, dockT);
        heroGroup.position.y += arcLiftY;
        heroGroup.quaternion.slerpQuaternions(
          scratch.heroQuat,
          scratch.dockQuat,
          dockT,
        );

        const blendedScale =
          THREE.MathUtils.lerp(heroRestScale, dockUniformScale, dockT) *
          postExit;
        heroGroup.scale.setScalar(Math.max(0.001, blendedScale));
        heroGroup.visible = true;
        nfcPedestalVisibleRef.current = false;
      }
    }
    heroWaveStrengthRef.current = 0;

    if (heroShadowRef.current) {
      heroShadowRef.current.visible = anim.heroWeight > 0.35;
    }

    // 3. Showroom 5-Pedestal Circular Orbital Stage
    const stageGroup = turntableStageRef.current;
    if (stageGroup) {
      if (anim.showcaseWeight <= 0.12) {
        stageGroup.visible = false;
      } else {
        stageGroup.position.set(0, stageY, 0);
        stageGroup.rotation.set(stageRotX, 0, 0);
        stageGroup.scale.setScalar(
          Math.max(0.001, stageScaleBase * anim.showcaseWeight),
        );
        stageGroup.visible = true;
      }
    }
  });

  return (
    <group>
      {/* Hero Interactive NFC Card — flies into Showroom Pedestal #2 */}
      <group ref={heroGroupRef} visible>
        <NfcCard waveStrengthRef={heroWaveStrengthRef} />
      </group>

      {/* Hero-only floor shadow baked once (frames=1) so it doesn't run dual blur passes every frame */}
      <group ref={heroShadowRef} visible>
        <ContactShadows
          position={[0, -1.65, 0]}
          opacity={0.28}
          scale={11}
          blur={2.4}
          far={4.5}
          frames={1}
          resolution={128}
          color="#111318"
        />
      </group>

      {/* 5-Pedestal Ethereal Circular Showroom Turntable */}
      <group ref={turntableStageRef} visible={false}>
        <ShowroomTurntable
          chapterFloatRef={chapterFloatRef}
          showcaseWeightRef={showcaseWeightRef}
          pointerXRef={pointerXRef}
          pointerYRef={pointerYRef}
          nfcWaveStrengthRef={turntableWaveStrengthRef}
          turntableRotYOutRef={turntableRotYOutRef}
          nfcPedestalVisibleRef={nfcPedestalVisibleRef}
          isMobile={isMobileStage}
        />
      </group>
    </group>
  );
}
