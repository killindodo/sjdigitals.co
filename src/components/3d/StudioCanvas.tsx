"use client";

import {
  Component,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Environment, Lightformer } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";
import { SceneController } from "./SceneController";
import { preloadStudioTextures } from "./useStudioTexture";

interface WebGLErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface WebGLErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<
  WebGLErrorBoundaryProps,
  WebGLErrorBoundaryState
> {
  public override state: WebGLErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): WebGLErrorBoundaryState {
    return { hasError: true };
  }

  public override render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}

let cachedWebGLSupported: boolean | null = null;

function isWebGLAvailable(): boolean {
  if (typeof window === "undefined") return false;
  if (cachedWebGLSupported !== null) return cachedWebGLSupported;

  try {
    const canvas = document.createElement("canvas");
    const ctx =
      canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    cachedWebGLSupported = Boolean(window.WebGLRenderingContext && ctx);
    if (ctx && "getExtension" in ctx) {
      ctx.getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch {
    cachedWebGLSupported = false;
  }
  return cachedWebGLSupported;
}

export function StudioCanvas() {
  const { isGpuPaused, reducedMotion } = useStudioRuntime();
  const [webglSupported] = useState<boolean>(() => isWebGLAvailable());
  const [contextLost, setContextLost] = useState(false);
  const contextCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (reducedMotion || !webglSupported) {
      return;
    }
    preloadStudioTextures();
    return () => {
      contextCleanupRef.current?.();
      contextCleanupRef.current = null;
    };
  }, [reducedMotion, webglSupported]);

  // Skip WebGL context creation entirely when user prefers reduced motion or WebGL is unavailable
  if (reducedMotion || !webglSupported) {
    return null;
  }

  const shouldPause = isGpuPaused || contextLost;

  return (
    <WebGLErrorBoundary fallback={null}>
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-10 pointer-events-none transition-opacity duration-300 ${
          shouldPause ? "opacity-0" : "opacity-100"
        }`}
      >
        <Canvas
          dpr={[1, 1.5]}
          frameloop={shouldPause ? "never" : "always"}
          camera={{ position: [0, 0.15, 6.2], fov: 38, near: 0.1, far: 50 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
          onCreated={({ gl }) => {
            contextCleanupRef.current?.();
            const dom = gl.domElement;
            const handleLost = (event: Event) => {
              event.preventDefault();
              setContextLost(true);
            };
            const handleRestored = () => {
              setContextLost(false);
            };
            dom.addEventListener("webglcontextlost", handleLost);
            dom.addEventListener("webglcontextrestored", handleRestored);
            contextCleanupRef.current = () => {
              dom.removeEventListener("webglcontextlost", handleLost);
              dom.removeEventListener("webglcontextrestored", handleRestored);
            };
          }}
        >
          {/* Offline-safe procedural studio lighting (ZERO external HDRI CDN) */}
          <Environment resolution={128} frames={1}>
            {/* Overhead Pearl Softbox */}
            <Lightformer
              form="rect"
              intensity={2.1}
              color="#F7F7F5"
              position={[0, 5.5, 1.5]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[12, 4.5, 1]}
            />
            {/* Warm Gold Key Strip */}
            <Lightformer
              form="rect"
              intensity={2.4}
              color="#FDE68A"
              position={[4.8, 2.2, 4.2]}
              rotation={[0, -Math.PI / 4, 0]}
              scale={[3.5, 6, 1]}
            />
            {/* Warm Solar Amber Kicker */}
            <Lightformer
              form="rect"
              intensity={1.3}
              color="#F59E0B"
              position={[3.6, -1.2, 2.8]}
              rotation={[0, -Math.PI / 3, 0]}
              scale={[2.2, 3.2, 1]}
            />
            {/* Cool Cyan Prismatic Rim */}
            <Lightformer
              form="rect"
              intensity={2.3}
              color="#38BDF8"
              position={[-5.2, 2.0, -2.5]}
              rotation={[0, Math.PI / 2.6, 0]}
              scale={[3.2, 6.5, 1]}
            />
            {/* Prismatic Violet Rim Accent */}
            <Lightformer
              form="rect"
              intensity={1.8}
              color="#A855F7"
              position={[-2.4, 3.8, -4.5]}
              rotation={[0.35, 0.3, 0]}
              scale={[4.5, 2.2, 1]}
            />
            {/* Pearl Studio Floor Bounce */}
            <Lightformer
              form="rect"
              intensity={1.5}
              color="#F7F7F5"
              position={[0, -4.2, 0.8]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={[12, 12, 1]}
            />
          </Environment>

          {/* Soft Studio Key & Fill Lights */}
          <ambientLight intensity={0.42} color="#F7F7F5" />
          <directionalLight
            position={[4.5, 6.0, 5.5]}
            intensity={1.35}
            color="#FFFBF0"
          />
          <directionalLight
            position={[-5.0, 3.0, -3.5]}
            intensity={0.65}
            color="#E0F2FE"
          />
          <directionalLight
            position={[0, -3.0, 4.0]}
            intensity={0.35}
            color="#FDE68A"
          />

          <SceneController />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
