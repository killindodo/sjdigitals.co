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

const CATALOG_W = 0.86;
const CATALOG_H = 1.04;

function createWhatsappCatalogTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = 620;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, "#141821");
    bg.addColorStop(1, "#0B0D12");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Emerald WhatsApp Business top bar
    ctx.fillStyle = "#16A34A";
    ctx.fillRect(0, 0, width, 96);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText("WhatsApp Catalog", 28, 56);

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText("1-CLICK ORDER", 28, 80);

    // 2x2 Product grid tiles
    const gap = 22;
    const tileW = (width - 56 - gap) / 2;
    const tileH = 176;
    const items = [
      { tag: "₹999", bar: "#22C55E" },
      { tag: "₹1,499", bar: "#F59E0B" },
      { tag: "₹2,500", bar: "#38BDF8" },
      { tag: "₹4,999", bar: "#D97706" },
    ];

    items.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const tx = 28 + col * (tileW + gap);
      const ty = 124 + row * (tileH + gap);

      ctx.fillStyle = "#1C212E";
      ctx.beginPath();
      ctx.roundRect(tx, ty, tileW, tileH, 18);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.1)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Thumbnail block
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.beginPath();
      ctx.roundRect(tx + 14, ty + 14, tileW - 28, 86, 12);
      ctx.fill();

      ctx.fillStyle = item.bar;
      ctx.fillRect(tx + 14, ty + 114, 52, 6);

      ctx.fillStyle = "#F5C469";
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillText(item.tag, tx + 14, ty + 154);
    });

    // Bottom Order CTA pill
    ctx.fillStyle = "#16A34A";
    ctx.beginPath();
    ctx.roundRect(28, 528, width - 56, 60, 30);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText("CART · ORDER NOW", width / 2, 565);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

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
  const catalogGroupRef = useRef<THREE.Group>(null);
  const catalogMatRef = useRef<THREE.MeshStandardMaterial>(null);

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

    // 6. Floating WhatsApp Business Catalog mini-card
    const catalogShellShape = createRoundedRectShape(CATALOG_W, CATALOG_H, 0.075);
    const catalogShellGeo = new THREE.ExtrudeGeometry(catalogShellShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 3,
      curveSegments: 14,
    });
    catalogShellGeo.translate(0, 0, -0.012);

    const catalogFaceGeo = createUvNormalizedRoundedPlane(
      CATALOG_W - 0.05,
      CATALOG_H - 0.05,
      0.055,
      14,
    );

    return {
      shellGeo,
      goldRimGeo,
      faceGeo,
      pinBodyGeo,
      pinRingGeo,
      catalogShellGeo,
      catalogFaceGeo,
    };
  }, []);

  useEffect(() => {
    const mat = catalogMatRef.current;
    const catalogTex = createWhatsappCatalogTexture();
    if (mat) {
      mat.map = catalogTex;
      mat.emissiveMap = catalogTex;
      mat.needsUpdate = true;
    }

    return () => {
      if (mat) {
        mat.map = null;
        mat.emissiveMap = null;
      }
      catalogTex.dispose();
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
          geometries.catalogShellGeo,
          geometries.catalogFaceGeo,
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

    const catalog = catalogGroupRef.current;
    if (catalog) {
      catalog.position.y = -0.52 + Math.cos(t * 1.35) * 0.04;
      catalog.rotation.y = 0.28 + Math.sin(t * 0.85) * 0.07;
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

      {/* Floating WhatsApp Business Catalog Mini-Card */}
      <group
        ref={catalogGroupRef}
        position={[-1.08, -0.52, 0.36]}
        rotation={[-0.04, 0.28, 0.05]}
      >
        <mesh geometry={geometries.catalogShellGeo}>
          <meshStandardMaterial
            color="#111318"
            metalness={0.78}
            roughness={0.34}
            envMapIntensity={1.15}
          />
        </mesh>
        <mesh geometry={geometries.catalogFaceGeo} position={[0, 0, 0.018]}>
          <meshStandardMaterial
            ref={catalogMatRef}
            color="#FFFFFF"
            emissive="#FFFFFF"
            emissiveIntensity={0.22}
            roughness={0.24}
            metalness={0.08}
          />
        </mesh>
        <mesh
          geometry={geometries.catalogFaceGeo}
          position={[0, 0, -0.018]}
          rotation={[0, Math.PI, 0]}
        >
          <meshStandardMaterial color="#181B22" metalness={0.74} roughness={0.38} />
        </mesh>
      </group>
    </group>
  );
}
