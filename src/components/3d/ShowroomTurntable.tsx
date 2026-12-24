"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GbpPin } from "./GbpPin";
import { Monitor } from "./Monitor";
import { NfcCard } from "./NfcCard";
import { BrandKitPedestal } from "./BrandKitPedestal";
import { InvitePedestal } from "./InvitePedestal";
import { disposeThreeResources } from "./studioGeometry";

export const PEDESTAL_COUNT = 5;
export const STEP_ANGLE = (Math.PI * 2) / PEDESTAL_COUNT; // 72 deg

// Base scale normalization per pedestal so all 5 models feel balanced on the turntable
export const PEDESTAL_BASE_SCALES: readonly number[] = [
  0.72, // 0: Monitor + QR stand
  0.84, // 1: NFC Smart Card
  0.78, // 2: BrandKitPedestal (Logo + Visiting Cards)
  0.76, // 3: GbpPin + WhatsApp Catalog
  0.70, // 4: InvitePedestal (9:16 Wedding Invite + Social Card)
];

export interface PedestalLocalPose {
  position: THREE.Vector3;
  euler: THREE.Euler;
  scale: number;
  focus: number;
}

/**
 * Shared exact math for any pedestal on the orbital turntable so SceneController
 * can fly the Hero NFC card seamlessly into Pedestal #2's exact orbital slot.
 */
export function computePedestalLocalPose(
  index: number,
  radius: number,
  turntableRotY: number,
  t: number,
  pointerX: number,
  pointerY: number,
  out?: PedestalLocalPose,
): PedestalLocalPose {
  const theta = index * STEP_ANGLE;
  const worldAngle = theta + turntableRotY;
  const delta = Math.atan2(Math.sin(worldAngle), Math.cos(worldAngle));
  const rawFocus = THREE.MathUtils.clamp(1 - Math.abs(delta) / STEP_ANGLE, 0, 1);
  const focus = rawFocus * rawFocus * (3 - 2 * rawFocus);

  const frontness = Math.cos(worldAngle);
  const sideScale = THREE.MathUtils.lerp(
    0.36,
    0.5,
    THREE.MathUtils.clamp((frontness + 1) * 0.5, 0, 1),
  );
  const zoomScale = THREE.MathUtils.lerp(sideScale, 1.32, focus);
  const scale = (PEDESTAL_BASE_SCALES[index] ?? 0.75) * zoomScale;

  const radialR = radius + 0.48 * focus;
  const floatY = Math.sin(t * 1.15 + index * 0.9) * (0.015 + 0.03 * focus);
  const liftY = THREE.MathUtils.lerp(-0.14, 0.22, focus) + floatY;

  const px = radialR * Math.sin(theta);
  const pz = radialR * Math.cos(theta);

  const idleYaw = Math.sin(t * 0.45 + index * 1.1) * 0.07 * focus;
  const sideTurn = -delta * 0.14 * (1 - focus);
  const rx = 0.03 - pointerY * 0.14 * focus;
  const ry = -turntableRotY + sideTurn + pointerX * 0.28 * focus + idleYaw;
  const rz = pointerX * -0.03 * focus;

  if (out) {
    out.position.set(px, liftY, pz);
    out.euler.set(rx, ry, rz, "XYZ");
    out.scale = scale;
    out.focus = focus;
    return out;
  }

  return {
    position: new THREE.Vector3(px, liftY, pz),
    euler: new THREE.Euler(rx, ry, rz, "XYZ"),
    scale,
    focus,
  };
}

/**
 * Generates an ethereal soft-blurred circular orbital ring texture with feathered edges
 * so the 5 floating services appear suspended in mid-air rather than on a solid platter.
 */
function createBlurredOrbitalRingTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    ctx.clearRect(0, 0, size, size);

    // 1. Wide soft-feathered radial mist halo (zero hard rim)
    const mistGrad = ctx.createRadialGradient(cx, cy, 120, cx, cy, size * 0.49);
    mistGrad.addColorStop(0, "rgba(255, 255, 255, 0.0)");
    mistGrad.addColorStop(0.26, "rgba(212, 178, 248, 0.16)");
    mistGrad.addColorStop(0.55, "rgba(132, 218, 248, 0.34)");
    mistGrad.addColorStop(0.76, "rgba(253, 198, 152, 0.42)");
    mistGrad.addColorStop(0.9, "rgba(245, 158, 11, 0.16)");
    mistGrad.addColorStop(1, "rgba(255, 255, 255, 0.0)");
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, 0, size, size);

    // 2. Luminous blurred orbital energy band matching the 5 circular paths
    const bandRadius = size * 0.375;
    for (let pass = 0; pass < 3; pass++) {
      const bandGrad = ctx.createLinearGradient(0, size, size, 0);
      bandGrad.addColorStop(0, "rgba(56, 189, 248, 0.34)");
      bandGrad.addColorStop(0.5, "rgba(168, 85, 247, 0.30)");
      bandGrad.addColorStop(1, "rgba(245, 158, 11, 0.36)");

      ctx.beginPath();
      ctx.arc(cx, cy, bandRadius, 0, Math.PI * 2);
      ctx.strokeStyle = bandGrad;
      ctx.lineWidth = pass === 0 ? 52 : pass === 1 ? 22 : 4;
      ctx.globalAlpha = pass === 0 ? 0.25 : pass === 1 ? 0.38 : 0.45;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 3. Faint dashed holographic telemetry track
    ctx.save();
    ctx.setLineDash([12, 14]);
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.425, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(217, 119, 6, 0.28)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // 4. Soft diffused glow nodes at all 5 orbital coordinates
    for (let i = 0; i < PEDESTAL_COUNT; i++) {
      const rad = i * STEP_ANGLE + Math.PI / 2;
      const px = cx + Math.cos(rad) * (size * 0.375);
      const py = cy + Math.sin(rad) * (size * 0.375);
      const nodeGlow = ctx.createRadialGradient(px, py, 2, px, py, 56);
      nodeGlow.addColorStop(0, "rgba(255, 255, 255, 0.65)");
      nodeGlow.addColorStop(0.35, "rgba(245, 158, 11, 0.28)");
      nodeGlow.addColorStop(1, "rgba(245, 158, 11, 0)");
      ctx.fillStyle = nodeGlow;
      ctx.beginPath();
      ctx.arc(px, py, 56, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function createPrismaticSpotlightTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    ctx.clearRect(0, 0, size, size);

    const sweep = ctx.createLinearGradient(0, 0, size, size);
    sweep.addColorStop(0, "#38BDF8");
    sweep.addColorStop(0.5, "#A855F7");
    sweep.addColorStop(1, "#F59E0B");

    const halo = ctx.createRadialGradient(cx, cy, 40, cx, cy, 246);
    halo.addColorStop(0, "rgba(255, 255, 255, 0.08)");
    halo.addColorStop(0.45, "rgba(255, 255, 255, 0.52)");
    halo.addColorStop(0.68, "rgba(255, 255, 255, 0.85)");
    halo.addColorStop(0.85, "rgba(255, 255, 255, 0.25)");
    halo.addColorStop(1, "rgba(255, 255, 255, 0)");

    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, size, size);

    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = sweep;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = "source-over";
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function createSoftAuraShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 122);
    grad.addColorStop(0, "rgba(168, 85, 247, 0.16)");
    grad.addColorStop(0.45, "rgba(56, 189, 248, 0.10)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export interface ShowroomTurntableProps {
  chapterFloatRef: MutableRefObject<number>;
  showcaseWeightRef: MutableRefObject<number>;
  pointerXRef: MutableRefObject<number>;
  pointerYRef: MutableRefObject<number>;
  nfcWaveStrengthRef: MutableRefObject<number>;
  turntableRotYOutRef: MutableRefObject<number>;
  nfcPedestalVisibleRef: MutableRefObject<boolean>;
  isMobile: boolean;
}

export function ShowroomTurntable({
  chapterFloatRef,
  showcaseWeightRef,
  pointerXRef,
  pointerYRef,
  nfcWaveStrengthRef,
  turntableRotYOutRef,
  nfcPedestalVisibleRef,
  isMobile,
}: ShowroomTurntableProps) {
  const turntableGroupRef = useRef<THREE.Group>(null);
  const spotlightRingRef = useRef<THREE.Mesh>(null);
  const spotlightMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const orbitalDiskMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const orbitalHaloMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const stageShadowMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const scratchPoseRef = useRef<PedestalLocalPose | null>(null);
  const pedestalRefs = useRef<(THREE.Group | null)[]>([
    null,
    null,
    null,
    null,
    null,
  ]);

  const currentRotYRef = useRef(0);

  const radius = isMobile ? 2.6 : 3.4;
  const diskRadius = radius + 0.9;
  const diskY = -0.96;

  const geometries = useMemo(() => {
    const orbitalAuraPlaneGeo = new THREE.PlaneGeometry(
      diskRadius * 2.18,
      diskRadius * 2.18,
    );
    orbitalAuraPlaneGeo.rotateX(-Math.PI / 2);

    const outerGlassRingGeo = new THREE.RingGeometry(
      radius - 0.16,
      radius + 0.18,
      96,
    );
    outerGlassRingGeo.rotateX(-Math.PI / 2);

    const spotlightGeo = new THREE.PlaneGeometry(2.75, 2.75);
    spotlightGeo.rotateX(-Math.PI / 2);

    const shadowPlaneGeo = new THREE.PlaneGeometry(
      diskRadius * 2.5,
      diskRadius * 2.5,
    );
    shadowPlaneGeo.rotateX(-Math.PI / 2);

    return {
      orbitalAuraPlaneGeo,
      outerGlassRingGeo,
      spotlightGeo,
      shadowPlaneGeo,
    };
  }, [diskRadius, radius]);

  useEffect(() => {
    const auraTex = createBlurredOrbitalRingTexture();
    const prismTex = createPrismaticSpotlightTexture();
    const shadowTex = createSoftAuraShadowTexture();

    const diskMat = orbitalDiskMatRef.current;
    const spotlightMat = spotlightMatRef.current;
    const shadowMat = stageShadowMatRef.current;

    if (diskMat) {
      diskMat.map = auraTex;
      diskMat.needsUpdate = true;
    }
    if (spotlightMat) {
      spotlightMat.map = prismTex;
      spotlightMat.needsUpdate = true;
    }
    if (shadowMat) {
      shadowMat.map = shadowTex;
      shadowMat.needsUpdate = true;
    }

    return () => {
      if (diskMat) diskMat.map = null;
      if (spotlightMat) spotlightMat.map = null;
      if (shadowMat) shadowMat.map = null;
      auraTex.dispose();
      prismTex.dispose();
      shadowTex.dispose();
    };
  }, []);

  useEffect(() => {
    return () => {
      disposeThreeResources({
        geometries: [
          geometries.orbitalAuraPlaneGeo,
          geometries.outerGlassRingGeo,
          geometries.spotlightGeo,
          geometries.shadowPlaneGeo,
        ],
      });
    };
  }, [geometries]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const turntable = turntableGroupRef.current;
    if (!turntable) return;

    const showcaseWeight = showcaseWeightRef.current;
    const floatIndex = THREE.MathUtils.clamp(chapterFloatRef.current, 0, 4);
    const targetRotY = -floatIndex * STEP_ANGLE;

    currentRotYRef.current = THREE.MathUtils.damp(
      currentRotYRef.current,
      targetRotY,
      12,
      dt,
    );
    turntable.rotation.y = currentRotYRef.current;
    turntableRotYOutRef.current = currentRotYRef.current;

    const pointerX = pointerXRef.current;
    const pointerY = pointerYRef.current;

    let nfcFocus = 0;

    if (!scratchPoseRef.current) {
      scratchPoseRef.current = {
        position: new THREE.Vector3(),
        euler: new THREE.Euler(),
        scale: 1,
        focus: 0,
      };
    }

    for (let i = 0; i < PEDESTAL_COUNT; i++) {
      const group = pedestalRefs.current[i];
      if (!group) continue;

      const pose = computePedestalLocalPose(
        i,
        radius,
        currentRotYRef.current,
        t,
        pointerX,
        pointerY,
        scratchPoseRef.current,
      );

      if (i === 1) {
        nfcFocus = pose.focus;
        group.visible = nfcPedestalVisibleRef.current;
      }

      group.scale.setScalar(pose.scale);
      group.position.copy(pose.position);
      group.rotation.copy(pose.euler);
    }

    nfcWaveStrengthRef.current = THREE.MathUtils.damp(
      nfcWaveStrengthRef.current,
      nfcFocus * showcaseWeight,
      6.5,
      dt,
    );

    if (orbitalDiskMatRef.current) {
      orbitalDiskMatRef.current.opacity = 0.85 * showcaseWeight;
    }
    if (orbitalHaloMatRef.current) {
      orbitalHaloMatRef.current.opacity = 0.24 * showcaseWeight;
    }
    if (stageShadowMatRef.current) {
      stageShadowMatRef.current.opacity = 0.55 * showcaseWeight;
    }

    if (spotlightRingRef.current && spotlightMatRef.current) {
      const pulse = 1 + Math.sin(t * 1.8) * 0.03;
      spotlightRingRef.current.scale.set(pulse, 1, pulse);
      spotlightRingRef.current.rotation.y = t * 0.16;
      spotlightMatRef.current.opacity = 0.72 * showcaseWeight;
    }
  });

  return (
    <group position={[0, 0, -radius]}>
      {/* Soft Ethereal Diffused Ambient Pool */}
      <mesh
        geometry={geometries.shadowPlaneGeo}
        position={[0, diskY - 0.05, 0]}
      >
        <meshBasicMaterial
          ref={stageShadowMatRef}
          transparent
          opacity={0.55}
          depthWrite={false}
        />
      </mesh>

      {/* Fixed Front-Center Blurred Prismatic Spotlight Halo */}
      <group position={[0, diskY + 0.03, radius + 0.42]}>
        <mesh ref={spotlightRingRef} geometry={geometries.spotlightGeo}>
          <meshBasicMaterial
            ref={spotlightMatRef}
            transparent
            opacity={0.72}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Translucent Blurred Circular Orbital Field + 5 Floating Pedestals */}
      <group ref={turntableGroupRef}>
        {/* Primary Ethereal Blurred Prismatic Orbit Texture (zero solid rim or opaque platter) */}
        <mesh geometry={geometries.orbitalAuraPlaneGeo} position={[0, diskY + 0.01, 0]}>
          <meshBasicMaterial
            ref={orbitalDiskMatRef}
            transparent
            opacity={0.85}
            depthWrite={false}
          />
        </mesh>

        {/* Faint Frosted Translucent Vapor Track */}
        <mesh geometry={geometries.outerGlassRingGeo} position={[0, diskY + 0.015, 0]}>
          <meshBasicMaterial
            ref={orbitalHaloMatRef}
            color="#FFFFFF"
            transparent
            opacity={0.24}
            depthWrite={false}
          />
        </mesh>

        {/* 5 Floating Mid-Air Service Pedestals */}
        <group
          ref={(el) => {
            pedestalRefs.current[0] = el;
          }}
        >
          <Monitor />
        </group>

        <group
          ref={(el) => {
            pedestalRefs.current[1] = el;
          }}
        >
          <NfcCard waveStrengthRef={nfcWaveStrengthRef} />
        </group>

        <group
          ref={(el) => {
            pedestalRefs.current[2] = el;
          }}
        >
          <BrandKitPedestal />
        </group>

        <group
          ref={(el) => {
            pedestalRefs.current[3] = el;
          }}
        >
          <GbpPin />
        </group>

        <group
          ref={(el) => {
            pedestalRefs.current[4] = el;
          }}
        >
          <InvitePedestal />
        </group>
      </group>
    </group>
  );
}
