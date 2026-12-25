import { NextResponse } from "next/server";
import { z } from "zod";
import { isRequestAdminAuthorized, isSameOriginRequest } from "@/lib/adminAuth";
import { updateSiteConfig, type StudioSiteConfig } from "@/lib/studioDb";
import { sanitizeText } from "@/lib/validation";

const SiteConfigSchema = z.object({
  promoBanner: z.object({
    enabled: z.boolean(),
    badge: z
      .string()
      .transform((v) => sanitizeText(v, { maxLength: 40 }))
      .pipe(z.string().min(1).max(40)),
    text: z
      .string()
      .transform((v) => sanitizeText(v, { maxLength: 180 }))
      .pipe(z.string().min(4).max(180)),
    ctaLabel: z
      .string()
      .transform((v) => sanitizeText(v, { maxLength: 32 }))
      .pipe(z.string().min(2).max(32)),
  }),
  followupPopup: z.object({
    enabled: z.boolean(),
    delaySeconds: z.number().int().min(3).max(120),
    headline: z
      .string()
      .transform((v) => sanitizeText(v, { maxLength: 90 }))
      .pipe(z.string().min(4).max(90)),
    subheadline: z
      .string()
      .transform((v) => sanitizeText(v, { maxLength: 220 }))
      .pipe(z.string().min(6).max(220)),
  }),
  starterBundles: z.object({
    enabled: z.boolean(),
  }),
  hiddenPortfolioIds: z
    .array(z.string().transform((v) => sanitizeText(v, { maxLength: 80 })))
    .max(50),
});

export async function PUT(request: Request): Promise<Response> {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Forbidden cross-origin request." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!isRequestAdminAuthorized(request)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = SiteConfigSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid studio settings.",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const saved = await updateSiteConfig(parsed.data satisfies StudioSiteConfig);
  return NextResponse.json(
    { ok: true, config: saved },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
