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

const BRAND_LOGO_PATH = "/media/sjlogo.webp";

const ALL_STUDIO_TEXTURE_PATHS: string[] = [
  ...Object.values(TEXTURE_SPECS).map((spec) => spec.path),
  BRAND_LOGO_PATH,
];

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

// ---------------------------------------------------------------------------
// Brand Logo Texture (/media/sjlogo.webp, 800x333) with procedural fallback
// ---------------------------------------------------------------------------

function createBrandLogoFallbackTexture(): THREE.CanvasTexture {
  const width = 800;
  const height = 333;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, width, height);

    const goldGrad = ctx.createLinearGradient(80, 40, width - 80, height - 40);
    goldGrad.addColorStop(0, "#F5C469");
    goldGrad.addColorStop(0.5, "#D97706");
    goldGrad.addColorStop(1, "#925C12");

    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(170, height / 2, 62, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = goldGrad;
    ctx.beginPath();
    ctx.arc(170, height / 2, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#F7F7F5";
    ctx.font = '700 54px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("SURYAJYOTI", 268, height / 2 - 22);

    ctx.fillStyle = "#F5C469";
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText("DIGITALS  ·  BRAND STUDIO", 272, height / 2 + 34);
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

function BrandLogoWebpSlot({
  children,
}: {
  children: (texture: THREE.Texture) => ReactNode;
}) {
  const texture = useTexture(BRAND_LOGO_PATH, configureStudioTexture);
  return <>{children(texture)}</>;
}

function BrandLogoFallbackSlot({
  children,
}: {
  children: (texture: THREE.Texture) => ReactNode;
}) {
  const texture = useSyncExternalStore(
    (listener) => {
      brandLogoListeners.add(listener);
      return () => brandLogoListeners.delete(listener);
    },
    () => brandLogoFallbackCache?.texture ?? null,
    () => null,
  );

  useEffect(() => {
    acquireBrandLogoFallback();
    return () => {
      releaseBrandLogoFallback();
    };
  }, []);

  if (!texture) return null;
  return <>{children(texture)}</>;
}

let brandLogoFallbackCache: { texture: THREE.CanvasTexture; refs: number } | null = null;
const brandLogoListeners = new Set<() => void>();

function acquireBrandLogoFallback(): void {
  if (brandLogoFallbackCache) {
    brandLogoFallbackCache.refs += 1;
    return;
  }
  brandLogoFallbackCache = {
    texture: createBrandLogoFallbackTexture(),
    refs: 1,
  };
  for (const listener of brandLogoListeners) listener();
}

function releaseBrandLogoFallback(): void {
  if (!brandLogoFallbackCache) return;
  brandLogoFallbackCache.refs -= 1;
  if (brandLogoFallbackCache.refs <= 0) {
    disposeTexture(brandLogoFallbackCache.texture);
    brandLogoFallbackCache = null;
    for (const listener of brandLogoListeners) listener();
  }
}

export function BrandLogoTexture({
  children,
}: {
  children: (texture: THREE.Texture) => ReactNode;
}) {
  const fallbackSlot = <BrandLogoFallbackSlot>{children}</BrandLogoFallbackSlot>;
  return (
    <TextureErrorBoundary fallback={fallbackSlot}>
      <Suspense fallback={fallbackSlot}>
        <BrandLogoWebpSlot>{children}</BrandLogoWebpSlot>
      </Suspense>
    </TextureErrorBoundary>
  );
}
