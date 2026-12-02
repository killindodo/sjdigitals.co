"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  createRoundedRectFrameShape,
  createRoundedRectShape,
  createUvNormalizedRoundedPlane,
  disposeThreeResources,
} from "./studioGeometry";
import { BrandLogoTexture } from "./useStudioTexture";

// Exact /media/sjlogo.webp dimensions (800 x 333 -> 2.4024 aspect ratio)
const LOGO_ASPECT = 800 / 333;
const LOGO_PLANE_W = 1.92;
const LOGO_PLANE_H = LOGO_PLANE_W / LOGO_ASPECT; // ~0.7992
const PLAQUE_W = 2.12;
const PLAQUE_H = LOGO_PLANE_H + 0.24; // ~1.0392

const CARD_W = 1.48;
const CARD_H = 0.88;

function createVisitingCardTexture(): THREE.CanvasTexture {
  const width = 888;
  const height = 528;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Matte anodized graphite background
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, "#161922");
    bg.addColorStop(1, "#0C0E13");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle CMYK 300 DPI corner crop marks & calibration strip
    ctx.strokeStyle = "rgba(217, 119, 6, 0.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, width - 48, height - 48);

    const cmyk = ["#06B6D4", "#EC4899", "#F59E0B", "#E5E7EB"];
    cmyk.forEach((hex, idx) => {
      ctx.fillStyle = hex;
      ctx.fillRect(46 + idx * 24, 46, 16, 8);
    });

    ctx.fillStyle = "#94A3B8";
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.textAlign = "left";
    ctx.fillText("CMYK // 300 DPI", 156, 56);

    // Brand name & title lines
    ctx.fillStyle = "#F7F7F5";
    ctx.font = '700 40px "Plus Jakarta Sans", sans-serif';
    ctx.fillText("SURYAJYOTI", 48, 226);

    ctx.fillStyle = "#F5C469";
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText("BRAND & PRINT IDENTITY", 48, 266);

    // Gold hairline divider + contact detail bars
    const gold = ctx.createLinearGradient(48, 0, 420, 0);
    gold.addColorStop(0, "#D97706");
    gold.addColorStop(1, "#F5C469");
    ctx.fillStyle = gold;
    ctx.fillRect(48, 304, 280, 3);

    ctx.fillStyle = "rgba(247, 247, 245, 0.72)";
    ctx.fillRect(48, 338, 240, 12);
    ctx.fillStyle = "rgba(247, 247, 245, 0.44)";
    ctx.fillRect(48, 368, 190, 10);
    ctx.fillRect(48, 394, 215, 10);

    // Dynamic QR badge on right
    const qrX = width - 230;
    const qrY = 172;
    const qrSize = 172;
    ctx.fillStyle = "#F7F7F5";
    ctx.beginPath();
    ctx.roundRect(qrX, qrY, qrSize, qrSize, 18);
    ctx.fill();

    const grid = 9;
    const pad = 18;
    const cell = (qrSize - pad * 2) / grid;
    ctx.fillStyle = "#111318";
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const isCorner =
          (r < 3 && c < 3) || (r < 3 && c >= grid - 3) || (r >= grid - 3 && c < 3);
        if (isCorner || (r * 13 + c * 29) % 5 < 2) {
          ctx.fillRect(
            qrX + pad + c * cell + 1,
            qrY + pad + r * cell + 1,
            cell - 2,
            cell - 2,
          );
        }
      }
    }

    ctx.fillStyle = "#F5C469";
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText("DYNAMIC QR", qrX + qrSize / 2, qrY + qrSize + 28);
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

export function BrandKitPedestal() {
  const plaqueGroupRef = useRef<THREE.Group>(null);
  const frontCardGroupRef = useRef<THREE.Group>(null);
  const backCardGroupRef = useRef<THREE.Group>(null);
  const cardMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const geometries = useMemo(() => {
    // 1. Frosted Pearl/Graphite brand logo plaque
    const plaqueShape = createRoundedRectShape(PLAQUE_W, PLAQUE_H, 0.11);
    const plaqueGeo = new THREE.ExtrudeGeometry(plaqueShape, {
      depth: 0.044,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 4,
      curveSegments: 18,
    });
    plaqueGeo.translate(0, 0, -0.022);

    const plaqueRimShape = createRoundedRectFrameShape(
      PLAQUE_W + 0.014,
      PLAQUE_H + 0.014,
      0.116,
      PLAQUE_W - 0.09,
      PLAQUE_H - 0.09,
      0.08,
    );
    const plaqueRimGeo = new THREE.ExtrudeGeometry(plaqueRimShape, {
      depth: 0.01,
      bevelEnabled: false,
      curveSegments: 18,
    });

    const logoPlaneGeo = createUvNormalizedRoundedPlane(
      LOGO_PLANE_W,
      LOGO_PLANE_H,
      0.03,
      12,
    );

    // 2. Matte-graphite CMYK visiting cards (layered silhouettes)
    const cardShape = createRoundedRectShape(CARD_W, CARD_H, 0.068);
    const cardGeo = new THREE.ExtrudeGeometry(cardShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 3,
      curveSegments: 16,
    });
    cardGeo.translate(0, 0, -0.011);

    const cardTrimShape = createRoundedRectFrameShape(
      CARD_W - 0.07,
      CARD_H - 0.07,
      0.046,
      CARD_W - 0.105,
      CARD_H - 0.105,
      0.036,
    );
    const cardTrimGeo = new THREE.ExtrudeGeometry(cardTrimShape, {
      depth: 0.004,
      bevelEnabled: false,
      curveSegments: 14,
    });

    const cardFaceGeo = createUvNormalizedRoundedPlane(
      CARD_W - 0.04,
      CARD_H - 0.04,
      0.056,
      14,
    );

    return {
      plaqueGeo,
      plaqueRimGeo,
      logoPlaneGeo,
      cardGeo,
      cardTrimGeo,
      cardFaceGeo,
    };
  }, []);

  useEffect(() => {
    const mat = cardMatRef.current;
    const cardTex = createVisitingCardTexture();
    if (mat) {
      mat.map = cardTex;
      mat.needsUpdate = true;
    }

    return () => {
      if (mat) {
        mat.map = null;
      }
      cardTex.dispose();
    };
  }, []);

  useEffect(() => {
    return () => {
      disposeThreeResources({
        geometries: [
          geometries.plaqueGeo,
          geometries.plaqueRimGeo,
          geometries.logoPlaneGeo,
          geometries.cardGeo,
          geometries.cardTrimGeo,
          geometries.cardFaceGeo,
        ],
      });
    };
  }, [geometries]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (plaqueGroupRef.current) {
      plaqueGroupRef.current.position.y = 0.44 + Math.sin(t * 1.15) * 0.026;
      plaqueGroupRef.current.rotation.y = -0.05 + Math.sin(t * 0.65) * 0.04;
    }
    if (frontCardGroupRef.current) {
      frontCardGroupRef.current.position.y = -0.46 + Math.cos(t * 1.25) * 0.02;
      frontCardGroupRef.current.rotation.z = -0.07 + Math.sin(t * 0.85) * 0.02;
    }
    if (backCardGroupRef.current) {
      backCardGroupRef.current.position.y = -0.36 + Math.sin(t * 1.05) * 0.02;
      backCardGroupRef.current.rotation.z = 0.14 - Math.sin(t * 0.85) * 0.02;
    }
  });

  return (
    <group>
      {/* Upper Brand Logo Emblem Plaque (Exact 800x333 Aspect) */}
      <group ref={plaqueGroupRef} position={[-0.04, 0.44, -0.04]} rotation={[0.04, -0.05, 0]}>
        <mesh geometry={geometries.plaqueGeo}>
          <meshPhysicalMaterial
            color="#F7F7F5"
            roughness={0.2}
            metalness={0.1}
            clearcoat={0.75}
            clearcoatRoughness={0.18}
            envMapIntensity={1.2}
          />
        </mesh>

        <mesh geometry={geometries.plaqueRimGeo} position={[0, 0, 0.026]}>
          <meshStandardMaterial
            color="#D97706"
            metalness={0.9}
            roughness={0.22}
            envMapIntensity={1.3}
          />
        </mesh>

        <mesh geometry={geometries.logoPlaneGeo} position={[0, 0, 0.039]}>
          <BrandLogoTexture>
            {(texture) => (
              <meshStandardMaterial
                map={texture}
                transparent
                alphaTest={0.04}
                roughness={0.26}
                metalness={0.12}
              />
            )}
          </BrandLogoTexture>
        </mesh>

        {/* Finished Anodized Graphite Backplate */}
        <mesh
          geometry={geometries.logoPlaneGeo}
          position={[0, 0, -0.03]}
          rotation={[0, Math.PI, 0]}
        >
          <meshStandardMaterial color="#111318" metalness={0.78} roughness={0.34} />
        </mesh>
      </group>

      {/* Back Angled Gold-Trimmed Visiting Card */}
      <group
        ref={backCardGroupRef}
        position={[-0.44, -0.36, 0.18]}
        rotation={[0.06, 0.24, 0.14]}
      >
        <mesh geometry={geometries.cardGeo}>
          <meshStandardMaterial
            color="#151922"
            metalness={0.76}
            roughness={0.36}
            envMapIntensity={1.1}
          />
        </mesh>
        <mesh geometry={geometries.cardTrimGeo} position={[0, 0, 0.015]}>
          <meshStandardMaterial color="#D97706" metalness={0.92} roughness={0.2} />
        </mesh>
        <mesh position={[-0.36, 0.16, 0.017]}>
          <torusGeometry args={[0.11, 0.016, 14, 32]} />
          <meshStandardMaterial color="#D97706" metalness={0.92} roughness={0.2} />
        </mesh>
        <mesh position={[-0.22, -0.14, 0.017]}>
          <boxGeometry args={[0.56, 0.024, 0.004]} />
          <meshStandardMaterial color="#D97706" metalness={0.9} roughness={0.22} />
        </mesh>
      </group>

      {/* Front Featured CMYK 300 DPI Visiting Card with Dynamic QR */}
      <group
        ref={frontCardGroupRef}
        position={[0.36, -0.46, 0.36]}
        rotation={[-0.04, -0.22, -0.07]}
      >
        <mesh geometry={geometries.cardGeo}>
          <meshStandardMaterial
            color="#D97706"
            metalness={0.9}
            roughness={0.22}
            envMapIntensity={1.3}
          />
        </mesh>
        <mesh geometry={geometries.cardFaceGeo} position={[0, 0, 0.017]}>
          <meshStandardMaterial
            ref={cardMatRef}
            color="#FFFFFF"
            roughness={0.32}
            metalness={0.28}
            envMapIntensity={1.0}
          />
        </mesh>
        <mesh
          geometry={geometries.cardFaceGeo}
          position={[0, 0, -0.017]}
          rotation={[0, Math.PI, 0]}
        >
          <meshStandardMaterial color="#111318" metalness={0.78} roughness={0.34} />
        </mesh>
      </group>
    </group>
  );
}
