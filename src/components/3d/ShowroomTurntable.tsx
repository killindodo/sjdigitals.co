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

const PEDESTAL_COUNT = 5;
const STEP_ANGLE = (Math.PI * 2) / PEDESTAL_COUNT; // 72 deg

// Base scale normalization per pedestal so all 5 models feel balanced on the turntable
const PEDESTAL_BASE_SCALES: readonly number[] = [
  0.76, // 0: Monitor + QR stand
  0.88, // 1: NFC Smart Card
  0.82, // 2: BrandKitPedestal (Logo + Visiting Cards)
  0.80, // 3: GbpPin + WhatsApp Catalog
  0.74, // 4: InvitePedestal (9:16 Wedding Invite + Social Card)
];

function createTurntableTicksTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;

    // Brushed graphite disk surface
    const radialBg = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5);
    radialBg.addColorStop(0, "#191D28");
    radialBg.addColorStop(0.68, "#12151D");
    radialBg.addColorStop(1, "#0C0E13");
    ctx.fillStyle = radialBg;
    ctx.fillRect(0, 0, size, size);

    // Subtle concentric frosted glass telemetry rings
    const ringRadii = [150, 250, 345, 428, 472];
    ringRadii.forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle =
        idx === 3 ? "rgba(217, 119, 6, 0.34)" : "rgba(247, 247, 245, 0.10)";
      ctx.lineWidth = idx === 3 ? 2 : 1.25;
      ctx.stroke();
    });

    // Radial degree tick markings around outer perimeter
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = ((deg - 90) * Math.PI) / 180;
      const isStation = deg % 72 === 0;
      const isMajor = deg % 15 === 0;
      const innerR = isStation ? 430 : isMajor ? 444 : 454;
      const outerR = 468;

      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * innerR, cy + Math.sin(rad) * innerR);
      ctx.lineTo(cx + Math.cos(rad) * outerR, cy + Math.sin(rad) * outerR);
      ctx.strokeStyle = isStation
        ? "#F59E0B"
        : isMajor
          ? "rgba(247, 247, 245, 0.42)"
          : "rgba(247, 247, 245, 0.16)";
      ctx.lineWidth = isStation ? 3.5 : isMajor ? 2 : 1;
      ctx.stroke();
    }

    // Station spokes linking hub to the 5 pedestals
    for (let i = 0; i < PEDESTAL_COUNT; i++) {
      const rad = i * STEP_ANGLE + Math.PI / 2; // matches (sin(theta), cos(theta)) mapping on top face
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * 150, cy + Math.sin(rad) * 150);
      ctx.lineTo(cx + Math.cos(rad) * 345, cy + Math.sin(rad) * 345);
      ctx.strokeStyle = "rgba(217, 119, 6, 0.28)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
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

    // Prismatic sweep gradient across the spotlight halo (#38BDF8 -> #A855F7 -> #F59E0B)
    const sweep = ctx.createLinearGradient(0, 0, size, size);
    sweep.addColorStop(0, "#38BDF8");
    sweep.addColorStop(0.5, "#A855F7");
    sweep.addColorStop(1, "#F59E0B");

    // Soft outer glow halo
    const halo = ctx.createRadialGradient(cx, cy, 115, cx, cy, 246);
    halo.addColorStop(0, "rgba(255, 255, 255, 0)");
    halo.addColorStop(0.35, "rgba(255, 255, 255, 0.45)");
    halo.addColorStop(0.55, "rgba(255, 255, 255, 0.85)");
    halo.addColorStop(0.76, "rgba(255, 255, 255, 0.25)");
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

function createDiskPadShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 122);
    grad.addColorStop(0, "rgba(17, 19, 24, 0.36)");
    grad.addColorStop(0.55, "rgba(17, 19, 24, 0.14)");
    grad.addColorStop(1, "rgba(17, 19, 24, 0)");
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
  isMobile: boolean;
}

export function ShowroomTurntable({
  chapterFloatRef,
  showcaseWeightRef,
  pointerXRef,
  pointerYRef,
  nfcWaveStrengthRef,
  isMobile,
}: ShowroomTurntableProps) {
  const turntableGroupRef = useRef<THREE.Group>(null);
  const spotlightRingRef = useRef<THREE.Mesh>(null);
  const spotlightMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const diskTopMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const stageShadowMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const pedestalRefs = useRef<(THREE.Group | null)[]>([
    null,
    null,
    null,
    null,
    null,
  ]);

  const currentRotYRef = useRef(0);

  const radius = isMobile ? 2.6 : 3.4;
  const diskRadius = radius + 0.62;
  const diskY = -0.98;

  const geometries = useMemo(() => {
    const diskBodyGeo = new THREE.CylinderGeometry(
      diskRadius,
      diskRadius * 1.02,
      0.085,
      72,
    );
    const diskTopGeo = new THREE.CircleGeometry(diskRadius - 0.03, 72);
    diskTopGeo.rotateX(-Math.PI / 2);

    const diskRimGeo = new THREE.TorusGeometry(diskRadius, 0.022, 14, 96);
    diskRimGeo.rotateX(-Math.PI / 2);

    const frostedRingGeo = new THREE.RingGeometry(
      diskRadius - 0.56,
      diskRadius - 0.06,
      72,
    );
    frostedRingGeo.rotateX(-Math.PI / 2);

    const spotlightGeo = new THREE.PlaneGeometry(2.45, 2.45);
    spotlightGeo.rotateX(-Math.PI / 2);

    const spotlightInnerRimGeo = new THREE.RingGeometry(0.68, 0.72, 56);
    spotlightInnerRimGeo.rotateX(-Math.PI / 2);

    const padRingGeo = new THREE.RingGeometry(0.48, 0.52, 48);
    padRingGeo.rotateX(-Math.PI / 2);

    const shadowPlaneGeo = new THREE.PlaneGeometry(diskRadius * 2.35, diskRadius * 2.35);
    shadowPlaneGeo.rotateX(-Math.PI / 2);

    return {
      diskBodyGeo,
      diskTopGeo,
      diskRimGeo,
      frostedRingGeo,
      spotlightGeo,
      spotlightInnerRimGeo,
      padRingGeo,
      shadowPlaneGeo,
    };
  }, [diskRadius]);

  useEffect(() => {
    const ticksTex = createTurntableTicksTexture();
    const prismTex = createPrismaticSpotlightTexture();
    const shadowTex = createDiskPadShadowTexture();

    const diskTopMat = diskTopMatRef.current;
    const spotlightMat = spotlightMatRef.current;
    const shadowMat = stageShadowMatRef.current;

    if (diskTopMat) {
      diskTopMat.map = ticksTex;
      diskTopMat.needsUpdate = true;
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
      if (diskTopMat) diskTopMat.map = null;
      if (spotlightMat) spotlightMat.map = null;
      if (shadowMat) shadowMat.map = null;
      ticksTex.dispose();
      prismTex.dispose();
      shadowTex.dispose();
    };
  }, []);

  useEffect(() => {
    return () => {
      disposeThreeResources({
        geometries: [
          geometries.diskBodyGeo,
          geometries.diskTopGeo,
          geometries.diskRimGeo,
          geometries.frostedRingGeo,
          geometries.spotlightGeo,
          geometries.spotlightInnerRimGeo,
          geometries.padRingGeo,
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

    // Smoothly damp turntable rotation (right-to-left sweep as floatIndex grows)
    currentRotYRef.current = THREE.MathUtils.damp(
      currentRotYRef.current,
      targetRotY,
      12,
      dt,
    );
    turntable.rotation.y = currentRotYRef.current;

    const pointerX = pointerXRef.current;
    const pointerY = pointerYRef.current;

    let nfcFocus = 0;

    for (let i = 0; i < PEDESTAL_COUNT; i++) {
      const group = pedestalRefs.current[i];
      if (!group) continue;

      const theta = i * STEP_ANGLE;
      const worldAngle = theta + currentRotYRef.current;
      // Wrapped signed distance from front-center (0 rad)
      const delta = Math.atan2(Math.sin(worldAngle), Math.cos(worldAngle));
      const rawFocus = THREE.MathUtils.clamp(1 - Math.abs(delta) / STEP_ANGLE, 0, 1);
      const focus = rawFocus * rawFocus * (3 - 2 * rawFocus);

      if (i === 1) {
        nfcFocus = focus;
      }

      // Adjacent left/right stay ~0.68; back-half shrinks slightly to ~0.52; active zooms to ~1.16
      const frontness = Math.cos(worldAngle);
      const sideScale = THREE.MathUtils.lerp(0.52, 0.7, THREE.MathUtils.clamp((frontness + 1) * 0.5, 0, 1));
      const zoomScale = THREE.MathUtils.lerp(sideScale, 1.16, focus);
      const finalScale = PEDESTAL_BASE_SCALES[i] * zoomScale;
      group.scale.setScalar(finalScale);

      // Pop forward slightly along radial outward direction when centered in spotlight
      const radialR = radius + 0.32 * focus;
      const floatY = Math.sin(t * 1.15 + i * 0.9) * (0.012 + 0.025 * focus);
      const liftY = THREE.MathUtils.lerp(-0.02, 0.16, focus) + floatY;
      group.position.set(
        radialR * Math.sin(theta),
        liftY,
        radialR * Math.cos(theta),
      );

      // Counteract turntable spin (-currentRotYRef) so every pedestal faces the camera (+Z),
      // with subtle inward showroom angle for side pedestals + pointer parallax on active pedestal
      const idleYaw = Math.sin(t * 0.45 + i * 1.1) * 0.07 * focus;
      const sideTurn = -delta * 0.14 * (1 - focus);
      group.rotation.y =
        -currentRotYRef.current + sideTurn + pointerX * 0.28 * focus + idleYaw;
      group.rotation.x = 0.03 - pointerY * 0.14 * focus;
      group.rotation.z = pointerX * -0.03 * focus;
    }

    // Drive NFC prismatic tap waves only when NFC Smart Cards is in front spotlight
    nfcWaveStrengthRef.current = THREE.MathUtils.damp(
      nfcWaveStrengthRef.current,
      nfcFocus * showcaseWeight,
      6.5,
      dt,
    );

    // Subtle breathing pulse on fixed front-center prismatic spotlight ring
    if (spotlightRingRef.current && spotlightMatRef.current) {
      const pulse = 1 + Math.sin(t * 1.8) * 0.025;
      spotlightRingRef.current.scale.set(pulse, 1, pulse);
      spotlightRingRef.current.rotation.y = t * 0.18;
      spotlightMatRef.current.opacity = 0.72 * showcaseWeight;
    }
  });

  return (
    <group position={[0, 0, -radius]}>
      {/* Soft Grounded Showroom Floor Shadow */}
      <mesh
        geometry={geometries.shadowPlaneGeo}
        position={[0, diskY - 0.06, 0]}
      >
        <meshBasicMaterial
          ref={stageShadowMatRef}
          transparent
          opacity={0.75}
          depthWrite={false}
        />
      </mesh>

      {/* Fixed Front-Center Prismatic Spotlight Ring (Marks Active Zone) */}
      <group position={[0, diskY + 0.056, radius + 0.32]}>
        <mesh ref={spotlightRingRef} geometry={geometries.spotlightGeo}>
          <meshBasicMaterial
            ref={spotlightMatRef}
            transparent
            opacity={0.72}
            depthWrite={false}
          />
        </mesh>
        <mesh geometry={geometries.spotlightInnerRimGeo} position={[0, 0.002, 0]}>
          <meshStandardMaterial
            color="#D97706"
            emissive="#F59E0B"
            emissiveIntensity={0.45}
            metalness={0.9}
            roughness={0.22}
          />
        </mesh>
      </group>

      {/* Spinning Circular Showroom Turntable Disk + 5 Pedestals */}
      <group ref={turntableGroupRef}>
        {/* Brushed Graphite Disk Chassis */}
        <mesh geometry={geometries.diskBodyGeo} position={[0, diskY, 0]}>
          <meshStandardMaterial
            color="#111318"
            metalness={0.82}
            roughness={0.32}
            envMapIntensity={1.2}
          />
        </mesh>

        {/* Radial Degree Tick Markings Top Surface */}
        <mesh geometry={geometries.diskTopGeo} position={[0, diskY + 0.044, 0]}>
          <meshStandardMaterial
            ref={diskTopMatRef}
            color="#FFFFFF"
            metalness={0.55}
            roughness={0.36}
            envMapIntensity={1.0}
          />
        </mesh>

        {/* Subtle Frosted Glass Outer Track Ring */}
        <mesh
          geometry={geometries.frostedRingGeo}
          position={[0, diskY + 0.047, 0]}
        >
          <meshPhysicalMaterial
            color="#F7F7F5"
            roughness={0.18}
            metalness={0.08}
            clearcoat={0.7}
            transparent
            opacity={0.14}
          />
        </mesh>

        {/* Chamfered Brushed Gold Outer Rim */}
        <mesh geometry={geometries.diskRimGeo} position={[0, diskY + 0.028, 0]}>
          <meshStandardMaterial
            color="#D97706"
            metalness={0.92}
            roughness={0.22}
            envMapIntensity={1.35}
          />
        </mesh>

        {/* 5 Station Mounting Pads Around the Ring */}
        {PEDESTAL_BASE_SCALES.map((_, idx) => {
          const theta = idx * STEP_ANGLE;
          return (
            <mesh
              key={`pad-${idx}`}
              geometry={geometries.padRingGeo}
              position={[
                radius * Math.sin(theta),
                diskY + 0.048,
                radius * Math.cos(theta),
              ]}
            >
              <meshStandardMaterial
                color="#D97706"
                metalness={0.88}
                roughness={0.25}
              />
            </mesh>
          );
        })}

        {/* 5 Dedicated Service Pedestals */}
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
