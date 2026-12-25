import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ADMIN_COOKIE_NAME,
  buildAdminSessionCookieHeader,
  createAdminSessionToken,
  isAdminConfigured,
  isRequestAdminAuthorized,
  verifyPasscodeAgainstSource,
} from "@/lib/adminAuth";
import { createRateLimiter, extractClientIp } from "@/lib/rateLimit";
import { getAdminPasswordHash } from "@/lib/studioDb";

const adminAuthRateLimiter = createRateLimiter({
  maxRequests: 6,
  windowMs: 15 * 60 * 1000,
  maxEntries: 1000,
});

const LoginSchema = z.object({
  passcode: z.string().min(1, "Passcode is required.").max(120),
});

function detectIsHttps(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.toLowerCase().startsWith("https");
  return request.url.startsWith("https://");
}

export async function GET(request: Request): Promise<Response> {
  const customHash = await getAdminPasswordHash().catch(() => null);
  return NextResponse.json(
    {
      ok: true,
      authenticated: isRequestAdminAuthorized(request),
      configured: isAdminConfigured() || Boolean(customHash),
      usingCustomPassword: Boolean(customHash),
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request): Promise<Response> {
  const storedHash = await getAdminPasswordHash().catch(() => null);
  if (!isAdminConfigured() && !storedHash) {
    return NextResponse.json(
      { ok: false, error: "Studio Admin passcode is not configured on this server." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const clientIp = extractClientIp(request.headers);
  const limit = adminAuthRateLimiter.check(clientIp);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Too many login attempts. Wait ${limit.retryAfterSeconds}s and retry.`,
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
  const parsed = LoginSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Enter your Studio Owner passcode." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!verifyPasscodeAgainstSource(parsed.data.passcode, storedHash)) {
    return NextResponse.json(
      { ok: false, error: "Incorrect Studio passcode." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const token = createAdminSessionToken();
  if (!token) {
    return NextResponse.json(
      { ok: false, error: "Unable to create session token." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { ok: true, authenticated: true },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "Set-Cookie": buildAdminSessionCookieHeader(token, detectIsHttps(request)),
      },
    },
  );
}

export async function DELETE(request: Request): Promise<Response> {
  const clearParts = [
    `${ADMIN_COOKIE_NAME}=`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    "Max-Age=0",
  ];
  if (detectIsHttps(request)) {
    clearParts.push("Secure");
  }
  return NextResponse.json(
    { ok: true, authenticated: false },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "Set-Cookie": clearParts.join("; "),
      },
    },
  );
}
