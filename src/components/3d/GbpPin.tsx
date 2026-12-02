"use client";

import { useEffect, useMemo, useRef } from "react";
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

// Exact 4:3 GBP card aspect ratio (1200 / 900 = 1.3333)
const CARD_ASPECT = TEXTURE_SPECS["gbp-card-ui"].aspectRatio;
const FACE_W = 2.04;
const FACE_H = FACE_W / CARD_ASPECT; // 1.53
const SHELL_W = 2.14;
const SHELL_H = FACE_H + 0.10; // 1.63

function createTeardropPinShape(): THREE.Shape {
  const headCenterY = 0.22;
  const headRadius = 0.42;
  const startAngle = -0.34;
  const endAngle = Math.PI + 0.34;
  const rightX = headRadius * Math.cos(startAngle);
  const joinY = headCenterY + headRadius * Math.sin(startAngle);

  const shape = new THREE.Shape();
  shape.moveTo(0, -0.56);
  shape.bezierCurveTo(0.15, -0.34, 0.38, -0.10, rightX, joinY);
  shape.absarc(0, headCenterY, headRadius, startAngle, endAngle, false);
  shape.bezierCurveTo(-0.38, -0.10, -0.15, -0.34, 0, -0.56);
  shape.closePath();

  const aperture = new THREE.Path();
  aperture.absarc(0, headCenterY, 0.195, 0, Math.PI * 2, true);
  shape.holes.push(aperture);

  return shape;
}

export function GbpPin() {
  const pinGroupRef = useRef<THREE.Group>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const pulseMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const geometries = useMemo(() => {
    // 1. Frosted-glass architectural card body
    const shellShape = createRoundedRectShape(SHELL_W, SHELL_H, 0.11);
    const shellGeo = new THREE.ExtrudeGeometry(shellShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 4,
      curveSegments: 18,
    });
    shellGeo.translate(0, 0, -0.018);

    // 2. Slim brushed-gold perimeter rim around card face
    const goldRimShape = createRoundedRectFrameShape(
      SHELL_W + 0.01,
      SHELL_H + 0.01,
      0.114,
      FACE_W + 0.016,
      FACE_H + 0.016,
      0.095,
    );
    const goldRimGeo = new THREE.ExtrudeGeometry(goldRimShape, {
      depth: 0.01,
      bevelEnabled: false,
      curveSegments: 18,
    });

    // 3. Exact 4:3 textured front card face + matte pearl back face
    const faceGeo = createUvNormalizedRoundedPlane(FACE_W, FACE_H, 0.09, 18);

    // 4. Sculpted architectural map pin body
    const pinShape = createTeardropPinShape();
    const pinBodyGeo = new THREE.ExtrudeGeometry(pinShape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.024,
      bevelSegments: 5,
      curveSegments: 28,
    });
    pinBodyGeo.translate(0, 0, -0.065);

    // 5. Brushed-gold inner collar ring inside aperture
    const pinRingGeo = new THREE.TorusGeometry(0.195, 0.038, 22, 48);

    return {
      shellGeo,
      goldRimGeo,
      faceGeo,
      pinBodyGeo,
      pinRingGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      disposeThreeResources({
        geometries: [
          geometries.shellGeo,
          geometries.goldRimGeo,
          geometries.faceGeo,
          geometries.pinBodyGeo,
          geometries.pinRingGeo,
        ],
      });
    };
  }, [geometries]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const pin = pinGroupRef.current;
    if (pin) {
      pin.position.y = 0.24 + Math.sin(t * 1.65) * 0.065;
      pin.rotation.y = -0.28 + Math.sin(t * 0.9) * 0.12;
      pin.rotation.z = -0.04 + Math.cos(t * 1.1) * 0.025;
    }

    const pulseRing = pulseRingRef.current;
    const pulseMat = pulseMatRef.current;
    if (pulseRing && pulseMat) {
      const phase = (t * 0.6) % 1;
      const s = 0.75 + phase * 1.35;
      pulseRing.scale.set(s, s, 1);
      pulseMat.opacity = (1 - phase) * (1 - phase) * 0.52;
    }
  });

  return (
    <group>
      {/* 4:3 Frosted-Glass 5.0-Star Google Business Profile Card */}
      <group position={[-0.24, -0.04, 0]} rotation={[0.04, 0.15, 0]}>
        {/* Frosted Pearl Glass Shell */}
        <mesh geometry={geometries.shellGeo}>
          <meshPhysicalMaterial
            color="#F7F7F5"
            roughness={0.18}
            metalness={0.08}
            clearcoat={0.75}
            clearcoatRoughness={0.16}
            transparent
            opacity={0.9}
            envMapIntensity={1.15}
          />
        </mesh>

        {/* Brushed Gold Frame Rim */}
        <mesh geometry={geometries.goldRimGeo} position={[0, 0, 0.021]}>
          <meshStandardMaterial
            color="#D97706"
            metalness={0.9}
            roughness={0.22}
            envMapIntensity={1.25}
          />
        </mesh>

        {/* Crisp 4:3 GBP UI Face */}
        <mesh geometry={geometries.faceGeo} position={[0, 0, 0.029]}>
          <StudioTexture textureKey="gbp-card-ui">
            {(texture) => (
              <meshStandardMaterial
                map={texture}
                emissive="#FFFFFF"
                emissiveMap={texture}
                emissiveIntensity={0.12}
                roughness={0.24}
                metalness={0.04}
              />
            )}
          </StudioTexture>
        </mesh>

        {/* Finished Pearl-Graphite Rear Plate */}
        <mesh
          geometry={geometries.faceGeo}
          position={[0, 0, -0.028]}
          rotation={[0, Math.PI, 0]}
        >
          <meshStandardMaterial
            color="#E5E7EB"
            roughness={0.38}
            metalness={0.18}
          />
        </mesh>
      </group>

      {/* Floating 3D Anodized-Graphite & Solar-Gold Architectural Map Pin */}
      <group
        ref={pinGroupRef}
        position={[1.04, 0.24, 0.34]}
        rotation={[0.05, -0.28, -0.04]}
      >
        {/* Anodized Graphite Pin Body */}
        <mesh geometry={geometries.pinBodyGeo}>
          <meshStandardMaterial
            color="#111318"
            metalness={0.84}
            roughness={0.26}
            envMapIntensity={1.25}
          />
        </mesh>

        {/* Brushed Solar-Gold Inner Aperture Ring */}
        <mesh geometry={geometries.pinRingGeo} position={[0, 0.22, 0]}>
          <meshStandardMaterial
            color="#D97706"
            metalness={0.92}
            roughness={0.2}
            envMapIntensity={1.35}
          />
        </mesh>

        {/* Glowing Solar Gold Core Beacon */}
        <mesh position={[0, 0.22, 0]}>
          <sphereGeometry args={[0.088, 24, 24]} />
          <meshStandardMaterial
            color="#F59E0B"
            emissive="#D97706"
            emissiveIntensity={0.45}
            metalness={0.85}
            roughness={0.2}
          />
        </mesh>

        {/* Subtle Cyan/Gold Location Radar Pulse Below Apex */}
        <mesh
          ref={pulseRingRef}
          position={[0, -0.72, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.16, 0.20, 40]} />
          <meshBasicMaterial
            ref={pulseMatRef}
            color="#D97706"
            transparent
            opacity={0.4}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
}
