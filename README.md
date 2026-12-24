# Suryajyoti Digitals (`suryajyoti.digital`)

Spatial studio website, interactive 3D NFC hardware showroom, instant package configurator, orbital client showcase, and lead-capture backend built with **Next.js 16**.

Operated by **Surya Jyoti Enterprises** — Gaya, Bihar, India.

## Tech Stack
- **Framework:** Next.js `16.4.6` (App Router, Turbopack, React `19.3`)
- **Styling:** Tailwind CSS `v4` (`src/app/globals.css`) — **Pearl × Graphite × Prismatic** design system (see [`DESIGN.md`](./DESIGN.md))
- **3D & Motion:** Three.js, React Three Fiber, Drei, GSAP (`@gsap/react`), Lenis, Framer Motion
- **Icons:** Lucide React
- **Validation & Storage:** Zod `v4`, embedded `node:sqlite` (with `/tmp` fallback on Vercel serverless)
- **SEO & Privacy:** `robots.ts`, `sitemap.ts`, `ProfessionalService` JSON-LD, OpenGraph/Twitter cards, PII-free consent-gated GA4

## Key Features
- **Interactive 3D Showroom:** Hero CR80 NFC smart card + 5-pedestal turntable scrubbed with Lenis + GSAP ScrollTrigger (auto-pauses when tab is hidden; falls back to optimized 2D card under `prefers-reduced-motion`).
- **Instant Package Configurator:** Starter combos, add-ons, bundle discounts, estimate dock, and WhatsApp studio handoff.
- **Orbital Client Showcase & Video Grid:** Rotary deck and viewport-aware MP4 reels.
- **Backend API & Owner Admin:** `/api/inquiry`, `/api/followup`, `/api/views`, `/api/site-config`, and protected `/admin` routes.

## Local Development

```bash
npm install
cp .env.example .env.local   # fill in optional env vars locally
npm run dev                  # http://localhost:3000
```

> **Runtime:** `package.json` targets `Node 24.x` (required for stable `node:sqlite`).

## Scripts
```bash
npm run dev      # Start local dev server
npm run lint     # Run ESLint
npm run build    # Production build
npm start        # Serve production build locally
```

### Unit Tests
```bash
node --experimental-strip-types --test src/lib/*.test.ts
```

## Project Structure
```text
src/
├── app/            Routes, API handlers, legal pages, admin, robots/sitemap
├── components/
│   ├── 3d/         R3F scene, pedestals, NFC card, procedural textures
│   ├── configurator/ Package builder, bundles, floor map, estimate dock
│   ├── contact/    Inquiry & callback modals
│   ├── hero/       Hero section & reduced-motion 2D preview
│   ├── motion/     Lenis + GSAP runtime provider, cursor, scroll reveals
│   ├── navigation/ Floating glass Navbar & Footer
│   ├── portfolio/  Rotary deck & viewport-aware video grid
│   └── services/   Scroll showcase, SpecHud, sample modal
├── data/           Brand config, services, pricing, portfolio, samples
└── lib/            SQLite DB, validation, quotation, analytics, rate limiting
```

## Security & Privacy
Security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, COOP/CORP, HSTS, `Permissions-Policy`) are enforced in `next.config.ts`. Analytics remain denied by default until accepted via `CookieConsent`.

## Deployment
Configured via `vercel.json` (Next.js framework, `Node 24.x`). **Never commit `.env*` secrets or `/data/*.db` files.**
