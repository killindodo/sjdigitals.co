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

// Exact 9:16 portrait wedding invite ratio (900 / 1600 = 0.5625)
const INVITE_ASPECT = TEXTURE_SPECS["invite-card-art"].aspectRatio;
const INVITE_FACE_W = 1.08;
const INVITE_FACE_H = INVITE_FACE_W / INVITE_ASPECT; // 1.92
const INVITE_FRAME_W = 1.16;
const INVITE_FRAME_H = INVITE_FACE_H + 0.08; // 2.00

// Companion 4:5 Social & Festival Creative Card behind the invite
const SOCIAL_W = 1.12;
const SOCIAL_H = 1.40;

function createSocialCreativeTexture(): THREE.CanvasTexture {
  const width = 640;
  const height = 800;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Rich dark graphite editorial background
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, "#151822");
    bg.addColorStop(1, "#0B0D12");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle prismatic header ribbon
    const prism = ctx.createLinearGradient(44, 0, width - 44, 0);
    prism.addColorStop(0, "#38BDF8");
    prism.addColorStop(0.5, "#A855F7");
    prism.addColorStop(1, "#F59E0B");
    ctx.fillStyle = prism;
    ctx.fillRect(44, 44, width - 88, 6);

    ctx.fillStyle = "#38BDF8";
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.textAlign = "left";
    ctx.fillText("FESTIVAL & AD CAMPAIGN", 44, 96);

    // Central geometric gold sunburst card
    const cx = width / 2;
    const cy = 340;
    const goldGrad = ctx.createLinearGradient(cx - 140, cy - 140, cx + 140, cy + 140);
    goldGrad.addColorStop(0, "#F5C469");
    goldGrad.addColorStop(0.6, "#D97706");
    goldGrad.addColorStop(1, "#925C12");

    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 3;
    for (const r of [76, 112, 148]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = goldGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();

    // Headline + CTA pill
    ctx.fillStyle = "#F7F7F5";
    ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("LAUNCH OFFER", cx, 578);

    ctx.fillStyle = "#94A3B8";
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText("Story · Post · Reel Covers", cx, 622);

    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cx - 170, 668, 340, 64, 32);
    ctx.fillStyle = "rgba(217, 119, 6, 0.16)";
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#F5C469";
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText("WHATSAPP READY", cx, 707);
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

export function InvitePedestal() {
  const inviteGroupRef = useRef<THREE.Group>(null);
  const socialGroupRef = useRef<THREE.Group>(null);
  const socialMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const geometries = useMemo(() => {
    // 1. Luxury 9:16 Brushed-Gold Wedding Invitation Frame
    const inviteChassisShape = createRoundedRectShape(
      INVITE_FRAME_W,
      INVITE_FRAME_H,
      0.072,
    );
    const inviteChassisGeo = new THREE.ExtrudeGeometry(inviteChassisShape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.007,
      bevelSegments: 4,
      curveSegments: 18,
    });
    inviteChassisGeo.translate(0, 0, -0.015);

    const inviteRimShape = createRoundedRectFrameShape(
      INVITE_FRAME_W - 0.02,
      INVITE_FRAME_H - 0.02,
      0.064,
      INVITE_FACE_W + 0.01,
      INVITE_FACE_H + 0.01,
      0.052,
    );
    const inviteRimGeo = new THREE.ExtrudeGeometry(inviteRimShape, {
      depth: 0.01,
      bevelEnabled: false,
      curveSegments: 18,
    });

    const inviteFaceGeo = createUvNormalizedRoundedPlane(
      INVITE_FACE_W,
      INVITE_FACE_H,
      0.048,
      18,
    );

    // 2. Companion Angled Social Creative Card Silhouette behind invite
    const socialChassisShape = createRoundedRectShape(SOCIAL_W, SOCIAL_H, 0.075);
    const socialChassisGeo = new THREE.ExtrudeGeometry(socialChassisShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 3,
      curveSegments: 16,
    });
    socialChassisGeo.translate(0, 0, -0.012);

    const socialFaceGeo = createUvNormalizedRoundedPlane(
      SOCIAL_W - 0.06,
      SOCIAL_H - 0.06,
      0.058,
      16,
    );

    return {
      inviteChassisGeo,
      inviteRimGeo,
      inviteFaceGeo,
      socialChassisGeo,
      socialFaceGeo,
    };
  }, []);

  useEffect(() => {
    const mat = socialMatRef.current;
    const socialTex = createSocialCreativeTexture();
    if (mat) {
      mat.map = socialTex;
      mat.emissiveMap = socialTex;
      mat.needsUpdate = true;
    }

    return () => {
      if (mat) {
        mat.map = null;
        mat.emissiveMap = null;
      }
      socialTex.dispose();
    };
  }, []);

  useEffect(() => {
    return () => {
      disposeThreeResources({
        geometries: [
          geometries.inviteChassisGeo,
          geometries.inviteRimGeo,
          geometries.inviteFaceGeo,
          geometries.socialChassisGeo,
          geometries.socialFaceGeo,
        ],
      });
    };
  }, [geometries]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (inviteGroupRef.current) {
      inviteGroupRef.current.position.y = Math.sin(t * 1.2) * 0.032;
      inviteGroupRef.current.rotation.y = -0.1 + Math.sin(t * 0.68) * 0.045;
    }
    if (socialGroupRef.current) {
      socialGroupRef.current.position.y = -0.06 + Math.cos(t * 1.1) * 0.028;
      socialGroupRef.current.rotation.z = -0.18 - Math.sin(t * 0.75) * 0.02;
    }
  });

  return (
    <group>
      {/* Companion Social & Festival Creative Card (Angled Behind) */}
      <group
        ref={socialGroupRef}
        position={[0.64, -0.06, -0.22]}
        rotation={[0.04, -0.26, -0.18]}
      >
        <mesh geometry={geometries.socialChassisGeo}>
          <meshStandardMaterial
            color="#111318"
            metalness={0.78}
            roughness={0.34}
            envMapIntensity={1.15}
          />
        </mesh>
        <mesh geometry={geometries.socialFaceGeo} position={[0, 0, 0.018]}>
          <meshStandardMaterial
            ref={socialMatRef}
            color="#FFFFFF"
            emissive="#FFFFFF"
            emissiveIntensity={0.2}
            roughness={0.28}
            metalness={0.12}
          />
        </mesh>
        <mesh
          geometry={geometries.socialFaceGeo}
          position={[0, 0, -0.018]}
          rotation={[0, Math.PI, 0]}
        >
          <meshStandardMaterial color="#181B22" metalness={0.74} roughness={0.38} />
        </mesh>
      </group>

      {/* Featured 9:16 Luxury Digital Wedding Invitation Frame */}
      <group
        ref={inviteGroupRef}
        position={[-0.18, 0, 0.16]}
        rotation={[0.03, -0.1, 0.03]}
      >
        {/* Brushed Gold Chamfered Bezel Chassis */}
        <mesh geometry={geometries.inviteChassisGeo}>
          <meshStandardMaterial
            color="#D97706"
            metalness={0.92}
            roughness={0.2}
            envMapIntensity={1.35}
          />
        </mesh>

        {/* Inner Gold Bezel Collar */}
        <mesh geometry={geometries.inviteRimGeo} position={[0, 0, 0.016]}>
          <meshStandardMaterial
            color="#F5C469"
            metalness={0.9}
            roughness={0.22}
            envMapIntensity={1.25}
          />
        </mesh>

        {/* 9:16 Royal Indian Wedding Invite Art Face */}
        <mesh geometry={geometries.inviteFaceGeo} position={[0, 0, 0.024]}>
          <StudioTexture textureKey="invite-card-art">
            {(texture) => (
              <meshStandardMaterial
                map={texture}
                roughness={0.34}
                metalness={0.06}
              />
            )}
          </StudioTexture>
        </mesh>

        {/* Finished Ivory Rear Stock */}
        <mesh
          geometry={geometries.inviteFaceGeo}
          position={[0, 0, -0.023]}
          rotation={[0, Math.PI, 0]}
        >
          <meshStandardMaterial
            color="#F5EFE3"
            roughness={0.5}
            metalness={0.08}
          />
        </mesh>
      </group>
    </group>
  );
}
