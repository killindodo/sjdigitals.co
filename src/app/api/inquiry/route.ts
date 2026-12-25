import { NextResponse } from "next/server";
import { deliverLeadInquiry } from "@/lib/leadDelivery";
import { calculateQuotation } from "@/lib/quotation";
import { extractClientIp, inquiryRateLimiter } from "@/lib/rateLimit";
import { insertLead } from "@/lib/studioDb";
import {
  isHoneypotTriggered,
  normalizeTierSelections,
  parseInquiryPayload,
} from "@/lib/validation";

const MAX_BODY_BYTES = 32 * 1024;

function buildRateLimitHeaders(
  remaining: number,
  resetAtMs: number,
  retryAfterSeconds?: number
): Record<string, string> {
  const headers: Record<string, string> = {
    "Cache-Control": "no-store",
    "X-RateLimit-Limit": String(inquiryRateLimiter.maxRequests),
    "X-RateLimit-Remaining": String(remaining),
    "X-RateLimit-Reset": String(Math.ceil(resetAtMs / 1000)),
  };

  if (typeof retryAfterSeconds === "number" && retryAfterSeconds > 0) {
    headers["Retry-After"] = String(retryAfterSeconds);
  }

  return headers;
}

export async function GET(): Promise<Response> {
  return NextResponse.json(
    { ok: false, error: "Method Not Allowed. Submit inquiries via POST." },
    {
      status: 405,
      headers: {
        Allow: "POST",
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function POST(request: Request): Promise<Response> {
  const clientIp = extractClientIp(request.headers);
  const rateLimit = inquiryRateLimiter.check(clientIp);

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: "Too many inquiry requests. Please try again in a few minutes.",
        retryAfterSeconds: rateLimit.retryAfterSeconds,
      },
      {
        status: 429,
        headers: buildRateLimitHeaders(
          rateLimit.remaining,
          rateLimit.resetAtMs,
          rateLimit.retryAfterSeconds
        ),
      }
    );
  }

  const baseHeaders = buildRateLimitHeaders(rateLimit.remaining, rateLimit.resetAtMs);

  const contentType = request.headers.get("content-type");
  if (
    contentType &&
    !contentType.toLowerCase().includes("application/json") &&
    !contentType.toLowerCase().includes("+json")
  ) {
    return NextResponse.json(
      { ok: false, error: "Content-Type must be application/json." },
      { status: 415, headers: baseHeaders }
    );
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Request payload is too large." },
        { status: 413, headers: baseHeaders }
      );
    }
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to read request body." },
      { status: 400, headers: baseHeaders }
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Request payload exceeds 32 KB limit." },
      { status: 413, headers: baseHeaders }
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Malformed JSON request body." },
      { status: 400, headers: baseHeaders }
    );
  }

  // Anti-bot tarpit: silently accept populated honeypot submissions without dispatching leads.
  if (isHoneypotTriggered(parsedJson)) {
    return NextResponse.json(
      { ok: true, id: "accepted" },
      { status: 200, headers: baseHeaders }
    );
  }

  const validation = parseInquiryPayload(parsedJson);
  if (!validation.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: validation.error,
        fieldErrors: validation.fieldErrors,
      },
      { status: 400, headers: baseHeaders }
    );
  }

  const tierSelections = normalizeTierSelections(validation.data.selectedTierIds);
  const quotation = calculateQuotation({
    stationIds: validation.data.selectedStationIds,
    tierSelections,
    addonIds: validation.data.selectedAddonIds,
  });

  const delivery = await deliverLeadInquiry({
    inquiry: validation.data,
    quotation,
  });

  if (!delivery.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: "Unable to dispatch your inquiry right now. Please contact us directly on WhatsApp or phone.",
      },
      { status: 502, headers: baseHeaders }
    );
  }

  await insertLead({
    id: delivery.id,
    name: validation.data.name,
    phone: validation.data.phone,
    email: validation.data.email,
    businessName: validation.data.businessName,
    stationIds: validation.data.selectedStationIds,
    estimateLabel: quotation.formattedTotalRange,
    message: validation.data.message,
    source: "inquiry_modal",
  });

  return NextResponse.json(
    {
      ok: true,
      id: delivery.id,
      mode: delivery.mode,
      quotation: delivery.quotation,
    },
    { status: 200, headers: baseHeaders }
  );
}
