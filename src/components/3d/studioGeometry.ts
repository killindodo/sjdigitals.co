import * as THREE from "three";

/**
 * Builds a centered rounded-rectangle THREE.Shape with corner radius clamped
 * safely below half the shortest edge.
 */
export function createRoundedRectShape(
  width: number,
  height: number,
  radius: number,
): THREE.Shape {
  const halfW = width / 2;
  const halfH = height / 2;
  const r = Math.min(Math.max(0, radius), halfW - 0.0001, halfH - 0.0001);

  const shape = new THREE.Shape();
  shape.moveTo(-halfW + r, -halfH);
  shape.lineTo(halfW - r, -halfH);
  shape.quadraticCurveTo(halfW, -halfH, halfW, -halfH + r);
  shape.lineTo(halfW, halfH - r);
  shape.quadraticCurveTo(halfW, halfH, halfW - r, halfH);
  shape.lineTo(-halfW + r, halfH);
  shape.quadraticCurveTo(-halfW, halfH, -halfW, halfH - r);
  shape.lineTo(-halfW, -halfH + r);
  shape.quadraticCurveTo(-halfW, -halfH, -halfW + r, -halfH);
  shape.closePath();

  return shape;
}

/**
 * Builds an outer rounded-rectangle shape punched with an inner rounded-rectangle
 * aperture for precision bezels and hairline perimeter frames.
 */
export function createRoundedRectFrameShape(
  outerWidth: number,
  outerHeight: number,
  outerRadius: number,
  innerWidth: number,
  innerHeight: number,
  innerRadius: number,
): THREE.Shape {
  const outer = createRoundedRectShape(outerWidth, outerHeight, outerRadius);
  const hw = innerWidth / 2;
  const hh = innerHeight / 2;
  const r = Math.min(Math.max(0, innerRadius), hw - 0.0001, hh - 0.0001);

  const hole = new THREE.Path();
  // Clockwise winding so ExtrudeGeometry treats it as a clean inner cutout
  hole.moveTo(-hw + r, -hh);
  hole.quadraticCurveTo(-hw, -hh, -hw, -hh + r);
  hole.lineTo(-hw, hh - r);
  hole.quadraticCurveTo(-hw, hh, -hw + r, hh);
  hole.lineTo(hw - r, hh);
  hole.quadraticCurveTo(hw, hh, hw, hh - r);
  hole.lineTo(hw, -hh + r);
  hole.quadraticCurveTo(hw, -hh, hw - r, -hh);
  hole.closePath();

  outer.holes.push(hole);
  return outer;
}

/**
 * Generates a rounded-rectangle ShapeGeometry with [0..1] normalized UVs
 * preserving exact texture aspect ratio without stretching.
 */
export function createUvNormalizedRoundedPlane(
  width: number,
  height: number,
  radius: number,
  curveSegments = 16,
): THREE.ShapeGeometry {
  const shape = createRoundedRectShape(width, height, radius);
  const geometry = new THREE.ShapeGeometry(shape, curveSegments);

  const position = geometry.attributes.position;
  const uvs = new Float32Array(position.count * 2);

  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    uvs[i * 2] = (x + width / 2) / width;
    uvs[i * 2 + 1] = (y + height / 2) / height;
  }

  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Normalizes planar X/Y UVs on an extruded frame/geometry into [0..1]
 * across its bounding box so linear gradient textures map cleanly.
 */
export function normalizePlanarUvs(
  geometry: THREE.BufferGeometry,
  width: number,
  height: number,
): THREE.BufferGeometry {
  const position = geometry.attributes.position;
  const uvs = new Float32Array(position.count * 2);

  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    uvs[i * 2] = THREE.MathUtils.clamp((x + width / 2) / width, 0, 1);
    uvs[i * 2 + 1] = THREE.MathUtils.clamp((y + height / 2) / height, 0, 1);
  }

  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return geometry;
}

/**
 * Creates a crisp 1D prismatic spectrum CanvasTexture (#38BDF8 -> #A855F7 -> #F59E0B)
 * for subtle edge highlights on dark graphite hardware.
 */
export function createPrismaticStripeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 8;

  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
    grad.addColorStop(0, "#38BDF8");
    grad.addColorStop(0.38, "#A855F7");
    grad.addColorStop(0.72, "#F59E0B");
    grad.addColorStop(1, "#38BDF8");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Disposes any provided Three.js geometries, materials, and textures cleanly.
 */
export function disposeThreeResources(resources: {
  geometries?: readonly (THREE.BufferGeometry | null | undefined)[];
  materials?: readonly (THREE.Material | null | undefined)[];
  textures?: readonly (THREE.Texture | null | undefined)[];
}): void {
  resources.geometries?.forEach((geo) => geo?.dispose());
  resources.materials?.forEach((mat) => mat?.dispose());
  resources.textures?.forEach((tex) => tex?.dispose());
}
