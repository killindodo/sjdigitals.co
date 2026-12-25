import { NextResponse, connection } from "next/server";
import { createRateLimiter, extractClientIp } from "@/lib/rateLimit";
import { getTotalViews, incrementAndGetViews } from "@/lib/studioDb";

const viewsRateLimiter = createRateLimiter({
  maxRequests: 20,
  windowMs: 60 * 1000,
  maxEntries: 5000,
});

export async function GET(): Promise<Response> {
  await connection();
  const totalViews = await getTotalViews();
  return NextResponse.json(
    { ok: true, totalViews },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request): Promise<Response> {
  const clientIp = extractClientIp(request.headers);
  const limit = viewsRateLimiter.check(clientIp);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many view updates." },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(limit.retryAfterSeconds),
        },
      },
    );
  }

  const totalViews = await incrementAndGetViews();
  return NextResponse.json(
    { ok: true, totalViews },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
