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

// Exact 9:16 portrait invite ratio (900 / 1600 = 0.5625)
const INVITE_ASPECT = TEXTURE_SPECS["invite-card-art"].aspectRatio;
const INVITE_FACE_W = 1.16;
const INVITE_FACE_H = INVITE_FACE_W / INVITE_ASPECT; // 2.0622
const INVITE_FRAME_W = 1.22;
const INVITE_FRAME_H = INVITE_FACE_H + 0.06;

const LEFT_CARD_W = 1.56;
const LEFT_CARD_H = 0.98;
const RIGHT_CARD_W = 1.0;
const RIGHT_CARD_H = 1.58;

export function CardFan() {
  const leftCardRef = useRef<THREE.Group>(null);
  const rightCardRef = useRef<THREE.Group>(null);
  const featuredCardRef = useRef<THREE.Group>(null);

  const geometries = useMemo(() => {
    // 1. Featured 9:16 digital invite gold-chamfered chassis & plane
    const inviteChassisShape = createRoundedRectShape(
      INVITE_FRAME_W,
      INVITE_FRAME_H,
      0.068,
    );
    const inviteChassisGeo = new THREE.ExtrudeGeometry(inviteChassisShape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 4,
      curveSegments: 18,
    });
    inviteChassisGeo.translate(0, 0, -0.013);

    const inviteFaceGeo = createUvNormalizedRoundedPlane(
      INVITE_FACE_W,
      INVITE_FACE_H,
      0.048,
      18,
    );

    // 2. Left horizontal matte-graphite visiting card + hairline gold trim
    const leftBodyShape = createRoundedRectShape(LEFT_CARD_W, LEFT_CARD_H, 0.068);
    const leftBodyGeo = new THREE.ExtrudeGeometry(leftBodyShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 3,
      curveSegments: 16,
    });
    leftBodyGeo.translate(0, 0, -0.011);

    const leftTrimShape = createRoundedRectFrameShape(
      LEFT_CARD_W - 0.10,
      LEFT_CARD_H - 0.10,
      0.044,
      LEFT_CARD_W - 0.135,
      LEFT_CARD_H - 0.135,
      0.036,
    );
    const leftTrimGeo = new THREE.ExtrudeGeometry(leftTrimShape, {
      depth: 0.004,
      bevelEnabled: false,
      curveSegments: 14,
    });

    // 3. Right vertical matte-graphite visiting card + hairline gold trim
    const rightBodyShape = createRoundedRectShape(RIGHT_CARD_W, RIGHT_CARD_H, 0.068);
    const rightBodyGeo = new THREE.ExtrudeGeometry(rightBodyShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 3,
      curveSegments: 16,
    });
    rightBodyGeo.translate(0, 0, -0.011);

    const rightTrimShape = createRoundedRectFrameShape(
      RIGHT_CARD_W - 0.10,
      RIGHT_CARD_H - 0.10,
      0.044,
      RIGHT_CARD_W - 0.135,
      RIGHT_CARD_H - 0.135,
      0.036,
    );
    const rightTrimGeo = new THREE.ExtrudeGeometry(rightTrimShape, {
      depth: 0.004,
      bevelEnabled: false,
      curveSegments: 14,
    });

    return {
      inviteChassisGeo,
      inviteFaceGeo,
      leftBodyGeo,
      leftTrimGeo,
      rightBodyGeo,
      rightTrimGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      disposeThreeResources({
        geometries: [
          geometries.inviteChassisGeo,
          geometries.inviteFaceGeo,
          geometries.leftBodyGeo,
          geometries.leftTrimGeo,
          geometries.rightBodyGeo,
          geometries.rightTrimGeo,
        ],
      });
    };
  }, [geometries]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    if (leftCardRef.current) {
      leftCardRef.current.rotation.z = 0.25 + Math.sin(t * 0.9) * 0.025;
      leftCardRef.current.position.y = -0.18 + Math.cos(t * 1.1) * 0.025;
    }

    if (rightCardRef.current) {
      rightCardRef.current.rotation.z = -0.21 - Math.sin(t * 0.9) * 0.025;
      rightCardRef.current.position.y = 0.06 + Math.sin(t * 1.1) * 0.025;
    }

    if (featuredCardRef.current) {
      featuredCardRef.current.position.y = Math.sin(t * 1.25) * 0.03;
      featuredCardRef.current.rotation.y = -0.08 + Math.sin(t * 0.7) * 0.04;
    }
  });

  return (
    <group>
      {/* Left Back Visiting Card Silhouette */}
      <group
        ref={leftCardRef}
        position={[-0.64, -0.18, -0.16]}
        rotation={[0.04, 0.22, 0.25]}
      >
        <mesh geometry={geometries.leftBodyGeo}>
          <meshStandardMaterial
            color="#111318"
            metalness={0.72}
            roughness={0.38}
            envMapIntensity={1.1}
          />
        </mesh>

        {/* Crisp Hairline Brushed Gold Trim (Front & Back) */}
        <mesh geometry={geometries.leftTrimGeo} position={[0, 0, 0.015]}>
          <meshStandardMaterial color="#D97706" metalness={0.9} roughness={0.22} />
        </mesh>
        <mesh
          geometry={geometries.leftTrimGeo}
          position={[0, 0, -0.015]}
          rotation={[0, Math.PI, 0]}
        >
          <meshStandardMaterial color="#D97706" metalness={0.9} roughness={0.22} />
        </mesh>

        {/* Minimalist Gold Brand Crest & Rule */}
        <mesh position={[-0.42, 0.20, 0.017]}>
          <boxGeometry args={[0.16, 0.16, 0.004]} />
          <meshStandardMaterial color="#D97706" metalness={0.92} roughness={0.2} />
        </mesh>
        <mesh position={[-0.24, -0.16, 0.017]}>
          <boxGeometry args={[0.56, 0.028, 0.004]} />
          <meshStandardMaterial color="#D97706" metalness={0.9} roughness={0.22} />
        </mesh>
      </group>

      {/* Right Back Visiting Card Silhouette */}
      <group
        ref={rightCardRef}
        position={[0.64, 0.06, -0.06]}
        rotation={[-0.03, -0.24, -0.21]}
      >
        <mesh geometry={geometries.rightBodyGeo}>
          <meshStandardMaterial
            color="#161922"
            metalness={0.74}
            roughness={0.36}
            envMapIntensity={1.1}
          />
        </mesh>

        {/* Crisp Hairline Brushed Gold Trim */}
        <mesh geometry={geometries.rightTrimGeo} position={[0, 0, 0.015]}>
          <meshStandardMaterial color="#D97706" metalness={0.9} roughness={0.22} />
        </mesh>
        <mesh
          geometry={geometries.rightTrimGeo}
          position={[0, 0, -0.015]}
          rotation={[0, Math.PI, 0]}
        >
          <meshStandardMaterial color="#D97706" metalness={0.9} roughness={0.22} />
        </mesh>

        {/* Minimalist Gold Monogram Ring & Divider */}
        <mesh position={[0.08, 0.34, 0.017]}>
          <torusGeometry args={[0.12, 0.016, 16, 36]} />
          <meshStandardMaterial color="#D97706" metalness={0.92} roughness={0.2} />
        </mesh>
        <mesh position={[0.08, -0.34, 0.017]}>
          <boxGeometry args={[0.42, 0.024, 0.004]} />
          <meshStandardMaterial color="#D97706" metalness={0.9} roughness={0.22} />
        </mesh>
      </group>

      {/* Featured Front 9:16 Luxury Digital Invite */}
      <group
        ref={featuredCardRef}
        position={[0.04, 0, 0.18]}
        rotation={[0.02, -0.08, -0.02]}
      >
        {/* Brushed Gold Chamfered Frame */}
        <mesh geometry={geometries.inviteChassisGeo}>
          <meshStandardMaterial
            color="#D97706"
            metalness={0.9}
            roughness={0.22}
            envMapIntensity={1.35}
          />
        </mesh>

        {/* 9:16 Ivory-Gold Digital Wedding Invite Front Face */}
        <mesh geometry={geometries.inviteFaceGeo} position={[0, 0, 0.0205]}>
          <StudioTexture textureKey="invite-card-art">
            {(texture) => (
              <meshStandardMaterial
                map={texture}
                roughness={0.38}
                metalness={0.06}
              />
            )}
          </StudioTexture>
        </mesh>

        {/* Finished Ivory Rear Card Stock */}
        <mesh
          geometry={geometries.inviteFaceGeo}
          position={[0, 0, -0.0205]}
          rotation={[0, Math.PI, 0]}
        >
          <meshStandardMaterial
            color="#F5EFE3"
            roughness={0.52}
            metalness={0.08}
          />
        </mesh>
      </group>
    </group>
  );
}
