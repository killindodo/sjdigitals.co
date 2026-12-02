"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { TEXTURE_SPECS } from "@/lib/proceduralTextures";
import {
  createRoundedRectFrameShape,
  createRoundedRectShape,
  createUvNormalizedRoundedPlane,
  disposeThreeResources,
} from "./studioGeometry";
import { StudioTexture } from "./useStudioTexture";

// Exact CR80 / nfc-card-front ratio (1200 / 756 = 1.5873)
const CARD_ASPECT = TEXTURE_SPECS["nfc-card-front"].aspectRatio;
const CHASSIS_W = 2.22;
const CHASSIS_H = CHASSIS_W / CARD_ASPECT; // ~1.3986
const FACE_W = 2.19;
const FACE_H = FACE_W / CARD_ASPECT; // ~1.3797

const WAVE_COLORS = ["#38BDF8", "#A855F7", "#F59E0B"] as const;

export interface NfcCardProps {
  /** Mutable normalized strength (0..1) read cleanly in useFrame without React renders */
  waveStrengthRef?: MutableRefObject<number>;
  /** Static fallback toggle when waveStrengthRef is not provided */
  showWaves?: boolean;
}

export function NfcCard({ waveStrengthRef, showWaves = false }: NfcCardProps) {
  const wavesGroupRef = useRef<THREE.Group>(null);
  const ringMeshRefs = useRef<(THREE.Mesh | null)[]>([null, null, null]);
  const ringMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([null, null, null]);

  const geometries = useMemo(() => {
    // 1. Chamfered gold bevel CR80 chassis (total depth = 0.033 + 2*0.006 = 0.045)
    const chassisShape = createRoundedRectShape(CHASSIS_W, CHASSIS_H, 0.106);
    const chassisGeo = new THREE.ExtrudeGeometry(chassisShape, {
      depth: 0.033,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.008,
      bevelSegments: 4,
      curveSegments: 20,
    });
    chassisGeo.translate(0, 0, -0.0165);

    // 2. Crisp rounded face planes (front + back) with zero UV stretching
    const faceGeo = createUvNormalizedRoundedPlane(FACE_W, FACE_H, 0.098, 20);

    // 3. Rounded CR80-proportioned prismatic tap-wave ring geometry
    const ringOuterW = 2.28;
    const ringOuterH = ringOuterW / CARD_ASPECT;
    const ringInnerW = 2.245;
    const ringInnerH = ringInnerW / CARD_ASPECT;
    const waveShape = createRoundedRectFrameShape(
      ringOuterW,
      ringOuterH,
      0.125,
      ringInnerW,
      ringInnerH,
      0.112,
    );
    const waveRingGeo = new THREE.ShapeGeometry(waveShape, 20);

    return {
      chassisGeo,
      faceGeo,
      waveRingGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      disposeThreeResources({
        geometries: [
          geometries.chassisGeo,
          geometries.faceGeo,
          geometries.waveRingGeo,
        ],
      });
    };
  }, [geometries]);

  useFrame((state) => {
    const wavesGroup = wavesGroupRef.current;
    if (!wavesGroup) return;

    const strength = waveStrengthRef
      ? waveStrengthRef.current
      : showWaves
        ? 1
        : 0;

    if (strength <= 0.01) {
      wavesGroup.visible = false;
      return;
    }

    wavesGroup.visible = true;
    const t = state.clock.elapsedTime;

    for (let i = 0; i < 3; i++) {
      const mesh = ringMeshRefs.current[i];
      const mat = ringMatRefs.current[i];
      if (!mesh || !mat) continue;

      const phase = (t * 0.52 + i * 0.333) % 1;
      const scale = 0.98 + phase * 0.56;
      const fade = (1 - phase) * (1 - phase) * 0.58 * strength;

      mesh.scale.set(scale, scale, 1);
      mesh.position.z = -0.04 - phase * 0.16;
      mat.opacity = fade;
    }
  });

  return (
    <group>
      {/* Chamfered Brushed-Gold CR80 Chassis */}
      <mesh geometry={geometries.chassisGeo}>
        <meshStandardMaterial
          color="#E09422"
          metalness={0.92}
          roughness={0.22}
          envMapIntensity={1.35}
        />
      </mesh>

      {/* Front Face Plane (+Z) */}
      <mesh geometry={geometries.faceGeo} position={[0, 0, 0.0235]}>
        <StudioTexture textureKey="nfc-card-front">
          {(texture) => (
            <meshStandardMaterial
              map={texture}
              roughness={0.34}
              metalness={0.38}
              envMapIntensity={0.95}
            />
          )}
        </StudioTexture>
      </mesh>

      {/* Back Face Plane (-Z, rotated PI around Y for outward normal & unmirrored text) */}
      <mesh
        geometry={geometries.faceGeo}
        position={[0, 0, -0.0235]}
        rotation={[0, Math.PI, 0]}
      >
        <StudioTexture textureKey="nfc-card-back">
          {(texture) => (
            <meshStandardMaterial
              map={texture}
              roughness={0.34}
              metalness={0.38}
              envMapIntensity={0.95}
            />
          )}
        </StudioTexture>
      </mesh>

      {/* Prismatic NFC Tap-Wave Rings */}
      <group ref={wavesGroupRef} visible={false}>
        {WAVE_COLORS.map((hex, index) => (
          <mesh
            key={hex}
            ref={(el) => {
              ringMeshRefs.current[index] = el;
            }}
            geometry={geometries.waveRingGeo}
          >
            <meshBasicMaterial
              ref={(el) => {
                ringMatRefs.current[index] = el;
              }}
              color={hex}
              transparent
              opacity={0}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
