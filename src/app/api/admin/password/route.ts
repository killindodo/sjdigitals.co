import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildAdminSessionCookieHeader,
  createAdminSessionToken,
  hashAdminPasscode,
  isRequestAdminAuthorized,
  isSameOriginRequest,
  verifyPasscodeAgainstSource,
} from "@/lib/adminAuth";
import { createRateLimiter, extractClientIp } from "@/lib/rateLimit";
import {
  clearAdminPasswordHash,
  getAdminPasswordHash,
  setAdminPasswordHash,
} from "@/lib/studioDb";

const passwordRateLimiter = createRateLimiter({
  maxRequests: 6,
  windowMs: 15 * 60 * 1000,
  maxEntries: 1000,
});

const ChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password.").max(120),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .max(120, "New password is too long."),
    confirmPassword: z.string().min(1, "Confirm your new password.").max(120),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "New passwords do not match.",
    path: ["confirmPassword"],
  });

function detectIsHttps(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.toLowerCase().startsWith("https");
  return request.url.startsWith("https://");
}

export async function POST(request: Request): Promise<Response> {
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

  const clientIp = extractClientIp(request.headers);
  const limit = passwordRateLimiter.check(clientIp);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Too many attempts. Wait ${limit.retryAfterSeconds}s and retry.`,
      },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(limit.retryAfterSeconds),
        },
      },
    );
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = ChangePasswordSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Check your password fields.",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const storedHash = await getAdminPasswordHash().catch(() => null);
  if (!verifyPasscodeAgainstSource(parsed.data.currentPassword, storedHash)) {
    return NextResponse.json(
      { ok: false, error: "Current password is incorrect." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const nextHash = hashAdminPasscode(parsed.data.newPassword);
  await setAdminPasswordHash(nextHash);

  const token = createAdminSessionToken();
  const headers: Record<string, string> = { "Cache-Control": "no-store" };
  if (token) {
    headers["Set-Cookie"] = buildAdminSessionCookieHeader(
      token,
      detectIsHttps(request),
    );
  }

  return NextResponse.json(
    {
      ok: true,
      message: "Admin password updated (salted scrypt hash saved).",
    },
    { status: 200, headers },
  );
}

export async function DELETE(request: Request): Promise<Response> {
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

  await clearAdminPasswordHash();
  return NextResponse.json(
    {
      ok: true,
      message: "Custom password cleared. Login now uses the server env default.",
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
