import * as THREE from "three";

export type TextureKey =
  | "nfc-card-front"
  | "nfc-card-back"
  | "web-screen-ui"
  | "gbp-card-ui"
  | "invite-card-art";

export interface TextureSpec {
  readonly path: string;
  readonly fallbackPngPath: string;
  readonly width: number;
  readonly height: number;
  readonly aspectRatio: number;
}

export const TEXTURE_SPECS: Readonly<Record<TextureKey, TextureSpec>> = {
  "nfc-card-front": {
    path: "/textures/nfc-card-front.webp",
    fallbackPngPath: "/textures/nfc-card-front.png",
    width: 1200,
    height: 756,
    aspectRatio: 1200 / 756,
  },
  "nfc-card-back": {
    path: "/textures/nfc-card-back.webp",
    fallbackPngPath: "/textures/nfc-card-back.png",
    width: 1200,
    height: 756,
    aspectRatio: 1200 / 756,
  },
  "web-screen-ui": {
    path: "/textures/web-screen-ui.webp",
    fallbackPngPath: "/textures/web-screen-ui.png",
    width: 1280,
    height: 720,
    aspectRatio: 1280 / 720,
  },
  "gbp-card-ui": {
    path: "/textures/gbp-card-ui.webp",
    fallbackPngPath: "/textures/gbp-card-ui.png",
    width: 1200,
    height: 900,
    aspectRatio: 1200 / 900,
  },
  "invite-card-art": {
    path: "/textures/invite-card-art.webp",
    fallbackPngPath: "/textures/invite-card-art.png",
    width: 900,
    height: 1600,
    aspectRatio: 900 / 1600,
  },
} as const;

export interface ProceduralTextureOptions {
  readonly anisotropy?: number;
}

type TextureRenderer = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
) => void;

const PALETTE = {
  pearl: "#F7F7F5",
  ivory: "#FAF6EE",
  graphite: "#111318",
  graphiteDeep: "#0B0D11",
  graphiteElevated: "#181B22",
  slate: "#5A6270",
  solarGold: "#D97706",
  goldLight: "#F5C469",
  goldMid: "#D99B38",
  goldDeep: "#925C12",
  cyan: "#38BDF8",
  violet: "#A855F7",
  emerald: "#16A34A",
} as const;

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createGoldGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): CanvasGradient {
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0, PALETTE.goldLight);
  grad.addColorStop(0.45, PALETTE.goldMid);
  grad.addColorStop(0.85, PALETTE.solarGold);
  grad.addColorStop(1, PALETTE.goldDeep);
  return grad;
}

function paintAnodizedGraphiteBase(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  const baseGrad = ctx.createRadialGradient(
    width * 0.38,
    height * 0.42,
    width * 0.08,
    width * 0.5,
    height * 0.5,
    width * 0.85,
  );
  baseGrad.addColorStop(0, "#1A1D25");
  baseGrad.addColorStop(0.65, PALETTE.graphite);
  baseGrad.addColorStop(1, PALETTE.graphiteDeep);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle brushed metal micro-lines for specular realism
  ctx.save();
  for (let y = 0; y < height; y += 3) {
    ctx.fillStyle =
      y % 6 === 0 ? "rgba(255, 255, 255, 0.015)" : "rgba(0, 0, 0, 0.04)";
    ctx.fillRect(0, y, width, 1);
  }
  ctx.restore();
}

function drawNfcChipEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  chipW: number,
  chipH: number,
): void {
  const x = cx - chipW / 2;
  const y = cy - chipH / 2;

  ctx.save();
  // Subtle circuit pin traces radiating out from chip
  ctx.strokeStyle = "rgba(217, 155, 56, 0.55)";
  ctx.lineWidth = 2;
  const traces: readonly [number, number, number, number][] = [
    [cx - 26, y, cx - 26, y - 48],
    [cx + 12, y, cx + 12, y - 66],
    [cx + 30, y, cx + 30, y - 38],
    [cx - 18, y + chipH, cx - 18, y + chipH + 54],
    [cx + 22, y + chipH, cx + 22, y + chipH + 40],
    [x, cy - 20, x - 56, cy - 20],
    [x, cy + 18, x - 44, cy + 18],
    [x + chipW, cy - 16, x + chipW + 52, cy - 16],
    [x + chipW, cy + 20, x + chipW + 38, cy + 20],
  ];
  for (const [x0, y0, x1, y1] of traces) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x1, y1, 3.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Gold chip body
  drawRoundedRectPath(ctx, x, y, chipW, chipH, 18);
  ctx.fillStyle = createGoldGradient(ctx, x, y, x + chipW, y + chipH);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.goldLight;
  ctx.stroke();

  // Internal contact pads
  ctx.strokeStyle = "rgba(17, 19, 24, 0.72)";
  ctx.lineWidth = 2.5;
  drawRoundedRectPath(ctx, cx - 26, cy - 28, 52, 56, 10);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x + 8, cy - 18);
  ctx.lineTo(cx - 26, cy - 18);
  ctx.moveTo(x + 8, cy + 18);
  ctx.lineTo(cx - 26, cy + 18);
  ctx.moveTo(cx + 26, cy - 18);
  ctx.lineTo(x + chipW - 8, cy - 18);
  ctx.moveTo(cx + 26, cy + 18);
  ctx.lineTo(x + chipW - 8, cy + 18);
  ctx.moveTo(cx, y + 6);
  ctx.lineTo(cx, cy - 28);
  ctx.moveTo(cx, cy + 28);
  ctx.lineTo(cx, y + chipH - 6);
  ctx.stroke();
  ctx.restore();
}

function drawContactlessWaves(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
): void {
  ctx.save();
  ctx.strokeStyle = createGoldGradient(
    ctx,
    originX,
    originY - 36,
    originX + 48,
    originY + 36,
  );
  ctx.lineCap = "round";
  const radii = [14, 24, 34, 44];
  radii.forEach((r, idx) => {
    ctx.lineWidth = 4.5 + idx * 0.4;
    ctx.beginPath();
    ctx.arc(originX, originY, r, -0.58, 0.58);
    ctx.stroke();
  });
  ctx.restore();
}

function drawCornerBrackets(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  inset: number,
): void {
  ctx.save();
  ctx.strokeStyle = createGoldGradient(ctx, inset, inset, width - inset, height - inset);
  ctx.fillStyle = PALETTE.goldMid;
  ctx.lineWidth = 2.2;

  // Top-left architectural bracket
  ctx.beginPath();
  ctx.moveTo(inset, inset + 120);
  ctx.lineTo(inset, inset);
  ctx.lineTo(inset + 180, inset);
  ctx.stroke();
  ctx.fillRect(inset - 4, inset - 4, 10, 10);

  // Bottom-right architectural bracket
  ctx.beginPath();
  ctx.moveTo(width - inset, height - inset - 120);
  ctx.lineTo(width - inset, height - inset);
  ctx.lineTo(width - inset - 180, height - inset);
  ctx.stroke();
  ctx.fillRect(width - inset - 6, height - inset - 6, 10, 10);
  ctx.restore();
}

function renderNfcCardFront(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  paintAnodizedGraphiteBase(ctx, width, height);
  drawCornerBrackets(ctx, width, height, 42);
  drawNfcChipEmblem(ctx, 198, height / 2, 128, 148);
  drawContactlessWaves(ctx, width - 118, 108);

  // Primary domain typography
  ctx.save();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '700 66px "Space Grotesk", "Inter", system-ui, sans-serif';
  ctx.textBaseline = "middle";
  ctx.fillText("suryajyoti.digital", 356, height / 2 - 18);

  ctx.fillStyle = PALETTE.goldMid;
  ctx.font = '600 20px "JetBrains Mono", "Inter", monospace';
  ctx.fillText("SURYAJYOTI DIGITALS  ·  NFC SMART IDENTITY", 360, height / 2 + 44);
  ctx.restore();
}

function renderNfcCardBack(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  paintAnodizedGraphiteBase(ctx, width, height);

  // Top and bottom brushed gold hairline rules
  ctx.save();
  ctx.fillStyle = createGoldGradient(ctx, 0, 0, width, 0);
  ctx.fillRect(0, 26, width, 3);
  ctx.fillRect(0, height - 29, width, 3);

  // Left brand identity block
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '600 58px "Space Grotesk", "Inter", system-ui, sans-serif';
  ctx.textBaseline = "alphabetic";
  ctx.fillText("Suryajyoti Digitals", 86, 356);

  ctx.fillStyle = PALETTE.goldMid;
  ctx.font = '500 32px "JetBrains Mono", monospace';
  ctx.fillText("suryajyoti.digital", 88, 418);

  ctx.fillStyle = "rgba(217, 155, 56, 0.85)";
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText("TAP OR SCAN TO CONNECT", 88, 466);

  // Right QR / NFC tap target reticle
  const boxSize = 376;
  const bx = width - 88 - boxSize;
  const by = (height - boxSize) / 2;
  const goldGrad = createGoldGradient(ctx, bx, by, bx + boxSize, by + boxSize);

  ctx.strokeStyle = "rgba(217, 155, 56, 0.55)";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(bx, by, boxSize, boxSize);

  // Heavy inner corner L-markers
  const corner = 46;
  const pad = 16;
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 7;
  const corners: readonly [number, number, number, number][] = [
    [bx + pad, by + pad, 1, 1],
    [bx + boxSize - pad, by + pad, -1, 1],
    [bx + pad, by + boxSize - pad, 1, -1],
    [bx + boxSize - pad, by + boxSize - pad, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * corner, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * corner);
    ctx.stroke();
  }

  // Concentric gold NFC tap rings
  const centerX = bx + boxSize / 2;
  const centerY = by + boxSize / 2;
  ctx.lineWidth = 3.2;
  for (const r of [46, 74, 102, 130]) {
    ctx.beginPath();
    ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
    ctx.strokeStyle = goldGrad;
    ctx.stroke();
  }
  ctx.restore();
}

function renderWebScreenUi(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  ctx.fillStyle = PALETTE.graphiteDeep;
  ctx.fillRect(0, 0, width, height);

  const splitX = 560;
  ctx.fillStyle = "#0F1218";
  ctx.fillRect(0, 0, splitX, height);

  // Editor header tab bar
  ctx.fillStyle = "#171B24";
  ctx.fillRect(0, 0, splitX, 46);
  const dotColors = ["#EF4444", "#F59E0B", "#10B981"];
  dotColors.forEach((color, idx) => {
    ctx.beginPath();
    ctx.fillStyle = color;
    ctx.arc(24 + idx * 20, 23, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = PALETTE.graphite;
  ctx.fillRect(96, 8, 168, 38);
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillRect(96, 8, 168, 2);
  ctx.fillStyle = "#E5E7EB";
  ctx.font = '500 14px "JetBrains Mono", monospace';
  ctx.fillText("Dashboard.tsx", 122, 32);
  ctx.fillStyle = "#94A3B8";
  ctx.fillText("metrics.ts", 290, 32);

  // Syntax-highlighted TypeScript code lines
  const codeLines: readonly [string, string][] = [
    ["import { useMemo } from 'react';", PALETTE.violet],
    ["import { MetricCard } from '@/ui';", PALETTE.cyan],
    ["", "#E2E8F0"],
    ["type StudioMetric = {", PALETTE.cyan],
    ["  label: string;", "#E2E8F0"],
    ["  value: string;", "#E2E8F0"],
    ["  accent: 'cyan' | 'amber';", PALETTE.goldLight],
    ["};", "#E2E8F0"],
    ["", "#E2E8F0"],
    ["export default function Studio() {", PALETTE.violet],
    ["  const metrics: StudioMetric[] = [", "#E2E8F0"],
    ["    { label: 'Uptime', value: '99.9%', accent: 'cyan' },", PALETTE.cyan],
    ["    { label: 'Lighthouse', value: '100', accent: 'amber' },", PALETTE.goldLight],
    ["    { label: 'LCP', value: '0.32s', accent: 'cyan' },", PALETTE.cyan],
    ["  ];", "#E2E8F0"],
    ["  return <Dashboard metrics={metrics} />;", "#A7F3D0"],
    ["}", PALETTE.violet],
  ];

  ctx.font = '400 16px "JetBrains Mono", monospace';
  codeLines.forEach(([line, color], idx) => {
    const y = 86 + idx * 34;
    ctx.fillStyle = "#475569";
    ctx.fillText(String(idx + 1).padStart(2, " "), 22, y);
    ctx.fillStyle = color;
    ctx.fillText(line, 64, y);
  });

  // Vertical divider
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(splitX, 0, 2, height);

  // Right preview canvas
  const px = splitX + 34;
  const pw = width - px - 34;

  // Header card
  drawRoundedRectPath(ctx, px, 32, pw, 82, 16);
  ctx.fillStyle = PALETTE.graphiteElevated;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.1)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(px + 42, 73, 18, 0, Math.PI * 2);
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = '700 30px "Space Grotesk", sans-serif';
  ctx.fillText("suryajyoti.digital", px + 76, 82);

  // 3 KPI cards
  const kpis: readonly { title: string; val: string; color: string }[] = [
    { title: "99.9% Uptime", val: "99.9%", color: PALETTE.cyan },
    { title: "100 Lighthouse", val: "100", color: PALETTE.goldLight },
    { title: "< 0.4s LCP", val: "0.32s", color: PALETTE.cyan },
  ];
  const gap = 18;
  const cardW = (pw - gap * 2) / 3;
  kpis.forEach((kpi, i) => {
    const cx = px + i * (cardW + gap);
    const cy = 138;
    drawRoundedRectPath(ctx, cx, cy, cardW, 132, 14);
    ctx.fillStyle = PALETTE.graphiteElevated;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.09)";
    ctx.stroke();

    ctx.fillStyle = kpi.color;
    ctx.fillRect(cx, cy + 16, 4, 100);

    ctx.fillStyle = "#94A3B8";
    ctx.font = '500 16px "Inter", sans-serif';
    ctx.fillText(kpi.title, cx + 20, cy + 44);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = '700 40px "Space Grotesk", sans-serif';
    ctx.fillText(kpi.val, cx + 20, cy + 98);
  });

  // Performance chart container
  const chartY = 294;
  const chartH = height - chartY - 32;
  drawRoundedRectPath(ctx, px, chartY, pw, chartH, 16);
  ctx.fillStyle = PALETTE.graphiteElevated;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.09)";
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = '600 20px "Space Grotesk", sans-serif';
  ctx.fillText("Performance Overview", px + 26, chartY + 42);

  // Grid & chart curves
  const gx = px + 36;
  const gy = chartY + 76;
  const gw = pw - 72;
  const gh = chartH - 118;
  ctx.strokeStyle = "rgba(255,255,255,0.07)";
  ctx.lineWidth = 1;
  for (let row = 0; row <= 4; row++) {
    const ly = gy + (gh / 4) * row;
    ctx.beginPath();
    ctx.moveTo(gx, ly);
    ctx.lineTo(gx + gw, ly);
    ctx.stroke();
  }

  const drawCurve = (pts: readonly number[], color: string): void => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    pts.forEach((norm, idx) => {
      const x = gx + (gw / (pts.length - 1)) * idx;
      const y = gy + gh * (1 - norm);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    pts.forEach((norm, idx) => {
      const x = gx + (gw / (pts.length - 1)) * idx;
      const y = gy + gh * (1 - norm);
      ctx.beginPath();
      ctx.fillStyle = color;
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  };

  drawCurve([0.72, 0.81, 0.9, 0.96, 0.98, 0.99, 1.0], PALETTE.cyan);
  drawCurve([0.48, 0.56, 0.64, 0.72, 0.78, 0.85, 0.94], PALETTE.goldLight);
}

function drawStarPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function renderGbpCardUi(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#EFEFEA");
  bg.addColorStop(1, PALETTE.pearl);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural grid lines
  ctx.strokeStyle = "rgba(17, 19, 24, 0.03)";
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  // Frosted glass card shell
  const cardX = 56;
  const cardY = 104;
  const cardW = width - 112;
  const cardH = height - 188;

  ctx.save();
  ctx.shadowColor = "rgba(17, 19, 24, 0.08)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
  ctx.fill();
  ctx.restore();

  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.strokeStyle = "rgba(17, 19, 24, 0.09)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top amber Google Maps badge
  const pinCx = width / 2;
  const pinCy = cardY + 86;
  ctx.beginPath();
  ctx.arc(pinCx, pinCy, 44, 0, Math.PI * 2);
  ctx.fillStyle = createGoldGradient(ctx, pinCx - 44, pinCy - 44, pinCx + 44, pinCy + 44);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(pinCx, pinCy - 6, 16, 0, Math.PI * 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(pinCx, pinCy - 6, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.solarGold;
  ctx.fill();

  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.solarGold;
  ctx.font = '600 18px "Inter", sans-serif';
  ctx.fillText("Verified on Google Maps", pinCx, cardY + 158);

  // Business name & location
  ctx.fillStyle = PALETTE.graphite;
  ctx.font = '700 68px "Space Grotesk", "Inter", sans-serif';
  ctx.fillText("Suryajyoti Digitals", pinCx, cardY + 244);

  ctx.fillStyle = PALETTE.slate;
  ctx.font = '500 26px "Inter", sans-serif';
  ctx.fillText("Digital Studio & Web Engineering  ·  Gaya, Bihar", pinCx, cardY + 294);

  // 5.0 stars row
  const starStartX = pinCx - 208;
  const starY = cardY + 354;
  ctx.fillStyle = "#F59E0B";
  for (let i = 0; i < 5; i++) {
    drawStarPolygon(ctx, starStartX + i * 44, starY, 18, 8);
  }
  ctx.textAlign = "left";
  ctx.fillStyle = "#F59E0B";
  ctx.font = '700 34px "Space Grotesk", sans-serif';
  ctx.fillText("5.0", starStartX + 216, starY + 11);

  ctx.fillStyle = PALETTE.solarGold;
  ctx.font = '500 22px "Inter", sans-serif';
  ctx.fillText("(128 Verified Reviews)", starStartX + 286, starY + 9);

  // Open status pill
  const pillW = 540;
  const pillX = pinCx - pillW / 2;
  const pillY = cardY + 394;
  drawRoundedRectPath(ctx, pillX, pillY, pillW, 56, 28);
  ctx.fillStyle = "#F9FAFB";
  ctx.fill();
  ctx.strokeStyle = "rgba(17,19,24,0.08)";
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.emerald;
  ctx.font = '600 24px "Inter", sans-serif';
  ctx.fillText("Open  ·  9:00 AM – 9:00 PM", pinCx, pillY + 36);

  // Bottom 3 action tiles + growth sparkline
  const tiles: readonly [string, string][] = [
    ["Call", "Get in touch"],
    ["Directions", "Find us easily"],
    ["Website", "Visit our site"],
  ];
  tiles.forEach(([title, sub], idx) => {
    const tx = cardX + 54 + idx * 198;
    const ty = cardY + 484;
    drawRoundedRectPath(ctx, tx, ty, 178, 108, 18);
    ctx.fillStyle = "#F8F8F6";
    ctx.fill();
    ctx.strokeStyle = "rgba(17,19,24,0.07)";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = PALETTE.graphite;
    ctx.font = '700 26px "Space Grotesk", sans-serif';
    ctx.fillText(title, tx + 89, ty + 48);
    ctx.fillStyle = PALETTE.slate;
    ctx.font = '500 17px "Inter", sans-serif';
    ctx.fillText(sub, tx + 89, ty + 80);
  });

  // +340% Map Views sparkline block
  const mx = cardX + 676;
  const my = cardY + 484;
  ctx.textAlign = "left";
  ctx.fillStyle = "#2563EB";
  ctx.font = '700 28px "Space Grotesk", sans-serif';
  ctx.fillText("+340%", mx + 24, my + 32);
  ctx.fillStyle = PALETTE.graphite;
  ctx.font = '600 20px "Inter", sans-serif';
  ctx.fillText("Map Views", mx + 24, my + 60);

  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(mx + 24, my + 104);
  ctx.lineTo(mx + 96, my + 90);
  ctx.lineTo(mx + 168, my + 78);
  ctx.lineTo(mx + 240, my + 48);
  ctx.lineTo(mx + 306, my + 16);
  ctx.stroke();
}

function renderInviteCardArt(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  const paper = ctx.createLinearGradient(0, 0, width, height);
  paper.addColorStop(0, "#FCF9F2");
  paper.addColorStop(0.5, PALETTE.ivory);
  paper.addColorStop(1, "#F6EFE1");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);

  const gold = createGoldGradient(ctx, 40, 40, width - 40, height - 40);

  // Double brushed gold editorial border
  ctx.save();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, width - 52, height - 52);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  // Corner botanical mandala arcs (top-left & bottom-right)
  const drawMandalaCorner = (cx: number, cy: number): void => {
    ctx.save();
    ctx.strokeStyle = "rgba(217, 155, 56, 0.45)";
    ctx.lineWidth = 1.6;
    for (const r of [90, 145, 200, 255]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let a = 0; a < 16; a++) {
      const ang = (a * Math.PI) / 8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 90, cy + Math.sin(ang) * 90);
      ctx.lineTo(cx + Math.cos(ang) * 255, cy + Math.sin(ang) * 255);
      ctx.stroke();
    }
    ctx.restore();
  };
  drawMandalaCorner(64, 64);
  drawMandalaCorner(width - 64, height - 64);

  // Top monogram wreath crest
  const cx = width / 2;
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, 300, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, 300, 82, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.goldMid;
  ctx.font = '500 44px Georgia, "Times New Roman", serif';
  ctx.fillText("A · A", cx, 316);

  // Subtitle + rule
  ctx.fillStyle = PALETTE.solarGold;
  ctx.font = '600 24px "Space Grotesk", "Inter", sans-serif';
  ctx.fillText("SHUBH VIVAH  ·  INVITATION", cx, 492);
  ctx.fillRect(cx - 210, 456, 420, 1.5);
  ctx.fillRect(cx - 210, 514, 420, 1.5);

  // Couple display names
  ctx.fillStyle = "#22252A";
  ctx.font = '500 138px Georgia, "Times New Roman", serif';
  ctx.fillText("Aarav", cx, 692);

  ctx.fillStyle = PALETTE.goldMid;
  ctx.font = 'italic 96px Georgia, "Times New Roman", serif';
  ctx.fillText("&", cx, 816);

  ctx.fillStyle = "#22252A";
  ctx.font = '500 138px Georgia, "Times New Roman", serif';
  ctx.fillText("Ananya", cx, 954);

  // Ornamental divider
  ctx.fillStyle = gold;
  ctx.fillRect(cx - 120, 1036, 240, 2);

  // Date & Venue copy
  ctx.fillStyle = "#2B2D33";
  ctx.font = '400 29px Georgia, "Times New Roman", serif';
  ctx.fillText("Saturday, 12 December · 7:00 PM IST ·", cx, 1126);
  ctx.fillText("Royal Heritage Courtyard, Gaya", cx, 1172);

  // Bottom RSVP pill
  const pillW = 560;
  const pillH = 104;
  const pillX = cx - pillW / 2;
  const pillY = 1246;
  drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.fill();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.fillStyle = PALETTE.goldDeep;
  ctx.font = '600 24px "Space Grotesk", "Inter", sans-serif';
  ctx.fillText("TAP TO RSVP & VIEW MAP", cx, pillY + 60);
  ctx.restore();
}

const TEXTURE_RENDERERS: Readonly<Record<TextureKey, TextureRenderer>> = {
  "nfc-card-front": renderNfcCardFront,
  "nfc-card-back": renderNfcCardBack,
  "web-screen-ui": renderWebScreenUi,
  "gbp-card-ui": renderGbpCardUi,
  "invite-card-art": renderInviteCardArt,
};

/**
 * Generates a client-safe procedural `THREE.CanvasTexture` matching the exact
 * dimensions and aspect ratio of the corresponding exported studio texture.
 */
export function createProceduralTexture(
  key: TextureKey,
  options?: ProceduralTextureOptions,
): THREE.CanvasTexture {
  if (typeof document === "undefined") {
    throw new Error(
      `createProceduralTexture("${key}") must be invoked in a client browser context.`,
    );
  }

  const spec = TEXTURE_SPECS[key];
  const canvas = document.createElement("canvas");
  canvas.width = spec.width;
  canvas.height = spec.height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error(
      `Failed to acquire 2D canvas rendering context for "${key}".`,
    );
  }

  TEXTURE_RENDERERS[key](ctx, spec.width, spec.height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.max(1, Math.min(16, options?.anisotropy ?? 8));
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;

  return texture;
}

/**
 * Safely disposes a Three.js texture if present.
 */
export function disposeTexture(
  tex: THREE.Texture | null | undefined,
): void {
  if (tex) {
    tex.dispose();
  }
}
