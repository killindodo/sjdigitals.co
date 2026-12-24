# DESIGN.md — Suryajyoti Digitals

Design system reference for AI coding agents and contributors working on `suryajyoti.digital`.

## 1. Visual Direction
**Theme:** *Pearl × Graphite × Prismatic* — luminous iridescent pearl backdrop inspired by spatial glass hardware showcases, paired with sharp graphite ink, frosted glass cards, and solar-amber interactive highlights.

## 2. Color Tokens (`src/app/globals.css`)
| Role | Token | Value |
| :--- | :--- | :--- |
| Primary canvas | `--bg-pearl` | `#F7F7F5` |
| Backdrop gradient | `.bg-apple-discover` | Luminous cyan/lavender/peach radial wash |
| Frosted light glass | `--surface-glass` | `rgba(255, 255, 255, 0.42)` + `blur(24px)` |
| Strong frosted glass | `--surface-glass-strong` | `rgba(255, 255, 255, 0.56)` |
| Frosted dark glass | `--surface-glass-dark` | `rgba(16, 19, 28, 0.74)` |
| Primary ink | `--ink-graphite` | `#111318` |
| Secondary ink | `--ink-slate` | `#374151` |
| Accent (sparingly) | `--accent-solar` | `#D97706` |
| Hover outline gradient | `.prismatic-border-hover` | `#38BDF8 → #A855F7 → #F59E0B → #EC4899` |

> Never flood backgrounds with neon purple/pink gradients. Prismatic colors belong strictly on **hover borders, tiny specular glows, and hardware accents**.

## 3. Typography (`src/app/layout.tsx`)
- **Display / Headings:** `Unbounded` (`--font-unbounded`), tight tracking (`-0.02em` to `-0.03em`)
- **Body / UI:** `Plus Jakarta Sans` (`--font-jakarta`)
- **Specs / Prices / Badges:** `JetBrains Mono` (`--font-jetbrains`), `tabular-nums`

## 4. Layout & Spacing
- Strict 4px / 8px Tailwind rhythm.
- Floating pill capsule navigation (`max-w-6xl` → `max-w-5xl` when scrolled).
- Primary interactive controls: **min `48px`** height on Hero/primary CTAs; **`>= 40px`** on footer links/buttons.
- Every interactive control must show a visible `focus-visible:outline-2` ring.

## 5. Motion & Reduced Motion
- **Smooth Scroll:** Lenis (`autoRaf: false`) driven by a single `gsap.ticker` loop inside `StudioRuntimeProvider.tsx`. **Do not** add `scroll-behavior: smooth` to `html` in CSS (it conflicts with Lenis & ScrollTrigger).
- **Easing:** `cubic-bezier(0.16, 1, 0.3, 1)` for tactile buttons and spring pills (`stiffness: 360, damping: 32`).
- **GPU Discipline:** Pause WebGL when tab is hidden; videos play only while in view; honor `prefers-reduced-motion: reduce` across CSS, Framer Motion, GSAP, and the 3D Hero (falls back to static CR80 NFC card via `next/image`).

## 6. Copywriting & Anti-Slop Rules
- Speak plainly about turnaround, INR pricing, and deliverables — avoid filler buzzwords (*seamless, robust, revolutionize, elevate, unlock your potential, game-changing*).
- Prefer real live client URLs, realistic INR figures, and verified screenshots over placeholder cards.

## 7. Asset & Performance Budget
- Prefer `.webp`/`.avif` for images and keep unreferenced media/starter SVGs out of `public/`.
- Keep fallback PNGs/JPGs only when explicitly referenced (`sjlogo.png` fallback, `og-image.png`, `samplelogo2-poster.jpg`).
- Target fast mobile loads on Indian 4G networks.

## 8. Portfolio Spatial Suite (DevPod Hybrid H4 × H2)
- Default view: **`SpatialConstellation.tsx`** — draggable 3D elliptical orbit ring over a perspective drafting-grid floor synced with a floating glass inspector plinth & lightbox.
- Alternate modes inside `VideoGrid.tsx`: **`Spatial Shelf`** (`SpatialExhibition.tsx`), **`Depth Wall`** (`SpatialVaultWall.tsx`), **`Rotary Stage`** (`RotaryPortfolioDeck.tsx`), and **`All Grid`**.
- GPU rule: zero extra WebGL contexts and zero `blur-3xl` inside `preserve-3d`; use CSS transforms + feathered radial washes only.

