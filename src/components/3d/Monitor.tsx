"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { TEXTURE_SPECS } from "@/lib/proceduralTextures";
import {
  createPrismaticStripeTexture,
  createRoundedRectFrameShape,
  createRoundedRectShape,
  createUvNormalizedRoundedPlane,
  disposeThreeResources,
  normalizePlanarUvs,
} from "./studioGeometry";
import { StudioTexture } from "./useStudioTexture";

const SCREEN_ASPECT = TEXTURE_SPECS["web-screen-ui"].aspectRatio; // 1280 / 720
const SCREEN_W = 2.28;
const SCREEN_H = SCREEN_W / SCREEN_ASPECT; // Exact 16:9 -> 1.2825

const BEZEL_W = 2.40;
const BEZEL_H = SCREEN_H + 0.12;
const CHASSIS_DEPTH = 0.052;

const QR_SCREEN_W = 0.46;
const QR_SCREEN_H = 0.92; // Exact 1:2 matching 512x1024 canvas

function createQrMenuPanelTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Matte graphite surface
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, "#151922");
    bg.addColorStop(1, "#0B0D11");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle top brushed-gold rule
    const gold = ctx.createLinearGradient(48, 0, width - 48, 0);
    gold.addColorStop(0, "#D97706");
    gold.addColorStop(0.5, "#F5C469");
    gold.addColorStop(1, "#D97706");
    ctx.fillStyle = gold;
    ctx.fillRect(48, 56, width - 96, 4);

    // Header badge
    ctx.fillStyle = "#38BDF8";
    ctx.beginPath();
    ctx.arc(68, 114, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#E5E7EB";
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.textAlign = "left";
    ctx.fillText("LIVE QR MENU", 90, 122);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = '700 36px "Space Grotesk", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("SURYAJYOTI", width / 2, 198);

    ctx.fillStyle = "#D99B38";
    ctx.font = '500 20px "Inter", sans-serif';
    ctx.fillText("Touchless Dining · Instant Sync", width / 2, 236);

    // Pearl white QR card block
    const cardSize = 344;
    const cx = (width - cardSize) / 2;
    const cy = 286;
    const radius = 26;

    ctx.beginPath();
    ctx.moveTo(cx + radius, cy);
    ctx.lineTo(cx + cardSize - radius, cy);
    ctx.quadraticCurveTo(cx + cardSize, cy, cx + cardSize, cy + radius);
    ctx.lineTo(cx + cardSize, cy + cardSize - radius);
    ctx.quadraticCurveTo(cx + cardSize, cy + cardSize, cx + cardSize - radius, cy + cardSize);
    ctx.lineTo(cx + radius, cy + cardSize);
    ctx.quadraticCurveTo(cx, cy + cardSize, cx, cy + cardSize - radius);
    ctx.lineTo(cx, cy + radius);
    ctx.quadraticCurveTo(cx, cy, cx + radius, cy);
    ctx.closePath();
    ctx.fillStyle = "#F7F7F5";
    ctx.fill();

    // Deterministic 21x21 QR matrix
    const grid = 21;
    const qrPad = 34;
    const qrInner = cardSize - qrPad * 2;
    const cell = qrInner / grid;
    const originX = cx + qrPad;
    const originY = cy + qrPad;

    const drawFinder = (gx: number, gy: number) => {
      ctx.fillStyle = "#111318";
      ctx.fillRect(originX + gx * cell, originY + gy * cell, cell * 7, cell * 7);
      ctx.fillStyle = "#F7F7F5";
      ctx.fillRect(originX + (gx + 1) * cell, originY + (gy + 1) * cell, cell * 5, cell * 5);
      ctx.fillStyle = "#111318";
      ctx.fillRect(originX + (gx + 2) * cell, originY + (gy + 2) * cell, cell * 3, cell * 3);
    };

    const inFinder = (r: number, c: number) =>
      (r < 8 && c < 8) || (r < 8 && c >= grid - 8) || (r >= grid - 8 && c < 8);

    drawFinder(0, 0);
    drawFinder(grid - 7, 0);
    drawFinder(0, grid - 7);

    // Data modules (deterministic hash)
    ctx.fillStyle = "#111318";
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        if (inFinder(r, c)) continue;
        // Timing lines
        if (r === 6 || c === 6) {
          if ((r + c) % 2 === 0) {
            ctx.fillRect(
              originX + c * cell + 0.6,
              originY + r * cell + 0.6,
              cell - 1.2,
              cell - 1.2,
            );
          }
          continue;
        }
        // Center alignment pattern accent in solar gold
        if (r >= 9 && r <= 11 && c >= 9 && c <= 11) {
          ctx.fillStyle = r === 10 && c === 10 ? "#D97706" : "#111318";
          ctx.fillRect(
            originX + c * cell + 0.6,
            originY + r * cell + 0.6,
            cell - 1.2,
            cell - 1.2,
          );
          ctx.fillStyle = "#111318";
          continue;
        }
        const hash = ((r * 37 + c * 73 + r * c * 19) % 11);
        if (hash < 5) {
          ctx.fillRect(
            originX + c * cell + 0.6,
            originY + r * cell + 0.6,
            cell - 1.2,
            cell - 1.2,
          );
        }
      }
    }

    // Bottom status CTA pill
    const pillW = 344;
    const pillH = 74;
    const pillX = (width - pillW) / 2;
    const pillY = 690;
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 37);
    ctx.fillStyle = "rgba(217, 119, 6, 0.14)";
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#F5C469";
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText("SCAN · ORDER · NO APP", width / 2, pillY + 45);

    // Table footer details
    ctx.fillStyle = "#94A3B8";
    ctx.font = '500 20px "Inter", sans-serif';
    ctx.fillText("Table 04  ·  Instant Menu Updates", width / 2, 830);

    ctx.fillStyle = "#38BDF8";
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText("suryajyoti.digital/menu", width / 2, 884);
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

export function Monitor() {
  const qrStandGroupRef = useRef<THREE.Group>(null);
  const prismaticMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const qrScreenMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const geometries = useMemo(() => {
    // 1. Anodized-graphite monitor chassis
    const chassisShape = createRoundedRectShape(BEZEL_W, BEZEL_H, 0.056);
    const chassisGeo = new THREE.ExtrudeGeometry(chassisShape, {
      depth: CHASSIS_DEPTH,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 4,
      curveSegments: 16,
    });
    chassisGeo.translate(0, 0, -CHASSIS_DEPTH / 2);

    // 2. Subtle prismatic inner bezel glint ring
    const glintOuterW = SCREEN_W + 0.042;
    const glintOuterH = SCREEN_H + 0.042;
    const glintShape = createRoundedRectFrameShape(
      glintOuterW,
      glintOuterH,
      0.036,
      SCREEN_W + 0.008,
      SCREEN_H + 0.008,
      0.024,
    );
    const glintGeo = new THREE.ExtrudeGeometry(glintShape, {
      depth: 0.006,
      bevelEnabled: false,
      curveSegments: 16,
    });
    normalizePlanarUvs(glintGeo, glintOuterW, glintOuterH);

    // 3. Exact 16:9 screen face plane
    const screenGeo = createUvNormalizedRoundedPlane(SCREEN_W, SCREEN_H, 0.022, 16);

    // 4. Weighted stand base (rounded architectural slab)
    const baseShape = createRoundedRectShape(1.16, 0.68, 0.08);
    const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 3,
      curveSegments: 14,
    });
    baseGeo.rotateX(Math.PI / 2);

    // 5. QR Mobile stand chassis + gold bevel frame + screen plane
    const qrChassisShape = createRoundedRectShape(0.54, 1.02, 0.058);
    const qrChassisGeo = new THREE.ExtrudeGeometry(qrChassisShape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.007,
      bevelSegments: 3,
      curveSegments: 14,
    });
    qrChassisGeo.translate(0, 0, -0.015);

    const qrGoldRimShape = createRoundedRectFrameShape(
      0.556,
      1.036,
      0.064,
      0.478,
      0.944,
      0.042,
    );
    const qrGoldRimGeo = new THREE.ExtrudeGeometry(qrGoldRimShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 3,
      curveSegments: 14,
    });

    const qrScreenGeo = createUvNormalizedRoundedPlane(
      QR_SCREEN_W,
      QR_SCREEN_H,
      0.036,
      14,
    );

    return {
      chassisGeo,
      glintGeo,
      screenGeo,
      baseGeo,
      qrChassisGeo,
      qrGoldRimGeo,
      qrScreenGeo,
    };
  }, []);

  // Attach procedural CanvasTextures inside useEffect and dispose cleanly
  useEffect(() => {
    const prismaticMat = prismaticMatRef.current;
    const qrMat = qrScreenMatRef.current;

    const prismaticTex = createPrismaticStripeTexture();
    const qrTex = createQrMenuPanelTexture();

    if (prismaticMat) {
      prismaticMat.map = prismaticTex;
      prismaticMat.emissiveMap = prismaticTex;
      prismaticMat.needsUpdate = true;
    }

    if (qrMat) {
      qrMat.map = qrTex;
      qrMat.emissiveMap = qrTex;
      qrMat.needsUpdate = true;
    }

    return () => {
      if (prismaticMat) {
        prismaticMat.map = null;
        prismaticMat.emissiveMap = null;
      }
      if (qrMat) {
        qrMat.map = null;
        qrMat.emissiveMap = null;
      }
      prismaticTex.dispose();
      qrTex.dispose();
    };
  }, []);

  // Dispose custom geometries on unmount
  useEffect(() => {
    return () => {
      disposeThreeResources({
        geometries: [
          geometries.chassisGeo,
          geometries.glintGeo,
          geometries.screenGeo,
          geometries.baseGeo,
          geometries.qrChassisGeo,
          geometries.qrGoldRimGeo,
          geometries.qrScreenGeo,
        ],
      });
    };
  }, [geometries]);

  // Subtle independent orbit/bob on companion mobile QR menu stand
  useFrame((state) => {
    const qrStand = qrStandGroupRef.current;
    if (!qrStand) return;
    const t = state.clock.elapsedTime;
    qrStand.position.y = -0.30 + Math.sin(t * 1.45) * 0.045;
    qrStand.position.x = 1.24 + Math.cos(t * 0.85) * 0.025;
    qrStand.rotation.y = -0.34 + Math.sin(t * 0.9) * 0.08;
    qrStand.rotation.z = 0.03 + Math.cos(t * 1.1) * 0.015;
  });

  return (
    <group>
      {/* Workstation Monitor Assembly */}
      <group position={[-0.18, 0.16, 0]}>
        {/* Anodized Graphite Chassis */}
        <mesh geometry={geometries.chassisGeo}>
          <meshStandardMaterial
            color="#111318"
            metalness={0.78}
            roughness={0.34}
            envMapIntensity={1.15}
          />
        </mesh>

        {/* Prismatic Rim Glint */}
        <mesh geometry={geometries.glintGeo} position={[0, 0, 0.036]}>
          <meshStandardMaterial
            ref={prismaticMatRef}
            color="#FFFFFF"
            emissive="#FFFFFF"
            emissiveIntensity={0.48}
            metalness={0.8}
            roughness={0.22}
          />
        </mesh>

        {/* Crisp 16:9 Web & Dashboard Screen */}
        <mesh geometry={geometries.screenGeo} position={[0, 0, 0.044]}>
          <StudioTexture textureKey="web-screen-ui">
            {(texture) => (
              <meshStandardMaterial
                map={texture}
                emissive="#FFFFFF"
                emissiveMap={texture}
                emissiveIntensity={0.28}
                roughness={0.2}
                metalness={0.04}
              />
            )}
          </StudioTexture>
        </mesh>

        {/* Top Studio Webcam Pill & Cyan Status LED */}
        <mesh position={[0, BEZEL_H / 2 - 0.032, 0.042]}>
          <boxGeometry args={[0.16, 0.018, 0.008]} />
          <meshStandardMaterial color="#0A0C10" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0.048, BEZEL_H / 2 - 0.032, 0.047]}>
          <sphereGeometry args={[0.0055, 12, 12]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#38BDF8"
            emissiveIntensity={1.6}
          />
        </mesh>

        {/* Rear VESA Mount Block */}
        <mesh position={[0, -0.05, -0.058]}>
          <boxGeometry args={[0.42, 0.36, 0.05]} />
          <meshStandardMaterial color="#181B22" metalness={0.76} roughness={0.38} />
        </mesh>

        {/* Angled Brushed Graphite-Aluminum Stand Neck */}
        <mesh position={[0, -0.56, -0.13]} rotation={[0.14, 0, 0]}>
          <boxGeometry args={[0.17, 1.02, 0.052]} />
          <meshStandardMaterial color="#232732" metalness={0.86} roughness={0.28} />
        </mesh>

        {/* Brushed Gold Collar Accent on Neck */}
        <mesh position={[0, -0.96, -0.185]} rotation={[0.14, 0, 0]}>
          <boxGeometry args={[0.195, 0.036, 0.068]} />
          <meshStandardMaterial color="#D97706" metalness={0.9} roughness={0.22} />
        </mesh>

        {/* Weighted Graphite Base */}
        <mesh geometry={geometries.baseGeo} position={[0, -1.03, -0.04]}>
          <meshStandardMaterial color="#111318" metalness={0.8} roughness={0.34} />
        </mesh>

        {/* Brushed Gold Base Foot Accent */}
        <mesh position={[0, -1.076, -0.04]}>
          <boxGeometry args={[1.08, 0.008, 0.60]} />
          <meshStandardMaterial color="#D97706" metalness={0.88} roughness={0.24} />
        </mesh>
      </group>

      {/* Companion Mobile QR Menu Stand */}
      <group
        ref={qrStandGroupRef}
        position={[1.24, -0.30, 0.44]}
        rotation={[0.04, -0.34, 0.03]}
      >
        {/* Matte-Graphite Phone Chassis */}
        <mesh geometry={geometries.qrChassisGeo}>
          <meshStandardMaterial
            color="#111318"
            metalness={0.76}
            roughness={0.36}
            envMapIntensity={1.1}
          />
        </mesh>

        {/* Brushed Gold Outer Perimeter Frame */}
        <mesh geometry={geometries.qrGoldRimGeo} position={[0, 0, 0.011]}>
          <meshStandardMaterial
            color="#D97706"
            metalness={0.9}
            roughness={0.22}
            envMapIntensity={1.3}
          />
        </mesh>

        {/* Crisp Procedural QR Menu Display */}
        <mesh geometry={geometries.qrScreenGeo} position={[0, 0, 0.024]}>
          <meshStandardMaterial
            ref={qrScreenMatRef}
            color="#FFFFFF"
            emissive="#FFFFFF"
            emissiveIntensity={0.24}
            roughness={0.22}
            metalness={0.05}
          />
        </mesh>

        {/* Brushed Gold Tabletop Easel Stand Foot */}
        <mesh position={[0, -0.52, -0.08]} rotation={[-0.24, 0, 0]}>
          <boxGeometry args={[0.38, 0.032, 0.28]} />
          <meshStandardMaterial color="#D97706" metalness={0.88} roughness={0.24} />
        </mesh>
      </group>
    </group>
  );
}
