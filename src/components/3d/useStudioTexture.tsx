"use client";

import {
  Component,
  Suspense,
  useEffect,
  useSyncExternalStore,
  type ErrorInfo,
  type ReactNode,
} from "react";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import {
  TEXTURE_SPECS,
  createProceduralTexture,
  disposeTexture,
  type TextureKey,
} from "@/lib/proceduralTextures";

const ALL_STUDIO_TEXTURE_PATHS: string[] = Object.values(TEXTURE_SPECS).map(
  (spec) => spec.path,
);

let hasPreloadedTextures = false;

/**
 * Preloads all 5 studio .webp textures once on the client.
 */
export function preloadStudioTextures(): void {
  if (typeof window === "undefined" || hasPreloadedTextures) {
    return;
  }
  hasPreloadedTextures = true;
  useTexture.preload(ALL_STUDIO_TEXTURE_PATHS);
}

// Kick off preload immediately when imported on the client
if (typeof window !== "undefined") {
  preloadStudioTextures();
}

function configureStudioTexture(
  loaded: THREE.Texture | THREE.Texture[],
): void {
  const textures = Array.isArray(loaded) ? loaded : [loaded];
  for (const tex of textures) {
    if (
      tex.colorSpace !== THREE.SRGBColorSpace ||
      tex.anisotropy !== 8 ||
      tex.minFilter !== THREE.LinearMipmapLinearFilter
    ) {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
    }
  }
}

/**
 * Suspends until the .webp studio texture is ready and enforces sRGB + 8x anisotropy.
 */
export function useStudioTexture(key: TextureKey): THREE.Texture {
  return useTexture(TEXTURE_SPECS[key].path, configureStudioTexture);
}

// ---------------------------------------------------------------------------
// Ref-counted external store for procedural fallback CanvasTextures
// Prevents Strict-Mode premature disposal & avoids setState-in-effect warnings.
// ---------------------------------------------------------------------------

interface ProceduralEntry {
  texture: THREE.CanvasTexture;
  refs: number;
}

const proceduralCache = new Map<TextureKey, ProceduralEntry>();
const proceduralListeners = new Map<TextureKey, Set<() => void>>();

function notifyProceduralListeners(key: TextureKey): void {
  const listeners = proceduralListeners.get(key);
  if (!listeners) return;
  for (const listener of listeners) {
    listener();
  }
}

function subscribeProcedural(key: TextureKey, listener: () => void): () => void {
  let listeners = proceduralListeners.get(key);
  if (!listeners) {
    listeners = new Set();
    proceduralListeners.set(key, listeners);
  }
  listeners.add(listener);
  return () => {
    listeners?.delete(listener);
    if (listeners && listeners.size === 0) {
      proceduralListeners.delete(key);
    }
  };
}

function acquireProceduralTexture(key: TextureKey): void {
  const existing = proceduralCache.get(key);
  if (existing) {
    existing.refs += 1;
    return;
  }

  const texture = createProceduralTexture(key, { anisotropy: 8 });
  proceduralCache.set(key, { texture, refs: 1 });
  notifyProceduralListeners(key);
}

function releaseProceduralTexture(key: TextureKey): void {
  const existing = proceduralCache.get(key);
  if (!existing) return;

  existing.refs -= 1;
  if (existing.refs <= 0) {
    proceduralCache.delete(key);
    disposeTexture(existing.texture);
    notifyProceduralListeners(key);
  }
}

function getProceduralSnapshot(key: TextureKey): THREE.CanvasTexture | null {
  return proceduralCache.get(key)?.texture ?? null;
}

/**
 * Generates an exact-ratio procedural THREE.CanvasTexture fallback and
 * disposes it cleanly via disposeTexture when no longer mounted.
 */
export function useProceduralStudioTexture(
  key: TextureKey,
): THREE.CanvasTexture | null {
  const texture = useSyncExternalStore(
    (listener) => subscribeProcedural(key, listener),
    () => getProceduralSnapshot(key),
    () => null,
  );

  useEffect(() => {
    acquireProceduralTexture(key);
    return () => {
      releaseProceduralTexture(key);
    };
  }, [key]);

  return texture;
}

// ---------------------------------------------------------------------------
// TextureErrorBoundary + Suspense slot for zero-crash texture rendering
// ---------------------------------------------------------------------------

export interface TextureErrorBoundaryProps {
  children: ReactNode;
  fallback: ReactNode;
  onError?: (error: Error, info: ErrorInfo) => void;
}

interface TextureErrorBoundaryState {
  hasError: boolean;
}

export class TextureErrorBoundary extends Component<
  TextureErrorBoundaryProps,
  TextureErrorBoundaryState
> {
  public override state: TextureErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): TextureErrorBoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onError?.(error, info);
  }

  public override render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function WebpTextureSlot({
  textureKey,
  children,
}: {
  textureKey: TextureKey;
  children: (texture: THREE.Texture) => ReactNode;
}) {
  const texture = useStudioTexture(textureKey);
  return <>{children(texture)}</>;
}

function ProceduralTextureSlot({
  textureKey,
  children,
}: {
  textureKey: TextureKey;
  children: (texture: THREE.Texture) => ReactNode;
}) {
  const texture = useProceduralStudioTexture(textureKey);
  if (!texture) {
    return null;
  }
  return <>{children(texture)}</>;
}

export interface StudioTextureProps {
  textureKey: TextureKey;
  children: (texture: THREE.Texture) => ReactNode;
}

/**
 * Resilient studio texture provider:
 * - Shows exact-ratio procedural CanvasTexture while loading or if .webp fails
 * - Upgrades seamlessly to preloaded .webp with SRGBColorSpace + 8x anisotropy
 */
export function StudioTexture({ textureKey, children }: StudioTextureProps) {
  const fallbackSlot = (
    <ProceduralTextureSlot textureKey={textureKey}>
      {children}
    </ProceduralTextureSlot>
  );

  return (
    <TextureErrorBoundary fallback={fallbackSlot}>
      <Suspense fallback={fallbackSlot}>
        <WebpTextureSlot textureKey={textureKey}>{children}</WebpTextureSlot>
      </Suspense>
    </TextureErrorBoundary>
  );
}
