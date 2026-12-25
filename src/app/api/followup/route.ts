import { NextResponse } from "next/server";
import { z } from "zod";
import { deliverLeadInquiry } from "@/lib/leadDelivery";
import { extractClientIp, inquiryRateLimiter } from "@/lib/rateLimit";
import { insertLead } from "@/lib/studioDb";
import {
  isHoneypotTriggered,
  normalizePhoneNumber,
  sanitizeText,
} from "@/lib/validation";

const MAX_BODY_BYTES = 16 * 1024;

const FollowUpSchema = z.object({
  name: z
    .string()
    .transform((v) => sanitizeText(v))
    .pipe(
      z
        .string()
        .min(2, "Please enter your name (at least 2 characters).")
        .max(80, "Name is too long."),
    ),
  phone: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => normalizePhoneNumber(v) !== null, {
      message: "Enter a valid 10 to 15 digit mobile or WhatsApp number.",
    })
    .transform((v) => normalizePhoneNumber(v) ?? v),
  interest: z
    .string()
    .optional()
    .transform((v) => (v ? sanitizeText(v, { maxLength: 100 }) : undefined)),
  source: z.enum(["followup_popup", "callback_strip"]).optional().default("followup_popup"),
});

export async function GET(): Promise<Response> {
  return NextResponse.json(
    { ok: false, error: "Method Not Allowed. Submit callbacks via POST." },
    { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request): Promise<Response> {
  const clientIp = extractClientIp(request.headers);
  const rateLimit = inquiryRateLimiter.check(clientIp);
  const headers: Record<string, string> = {
    "Cache-Control": "no-store",
    "X-RateLimit-Limit": String(inquiryRateLimiter.maxRequests),
    "X-RateLimit-Remaining": String(rateLimit.remaining),
  };

  if (!rateLimit.allowed) {
    headers["Retry-After"] = String(rateLimit.retryAfterSeconds);
    return NextResponse.json(
      {
        ok: false,
        error: "Too many callback requests. Please try again in a few minutes or message us on WhatsApp.",
      },
      { status: 429, headers },
    );
  }

  const contentType = request.headers.get("content-type");
  if (
    contentType &&
    !contentType.toLowerCase().includes("application/json") &&
    !contentType.toLowerCase().includes("+json")
  ) {
    return NextResponse.json(
      { ok: false, error: "Content-Type must be application/json." },
      { status: 415, headers },
    );
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to read request body." },
      { status: 400, headers },
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Payload too large." },
      { status: 413, headers },
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400, headers },
    );
  }

  if (isHoneypotTriggered(parsedJson)) {
    return NextResponse.json({ ok: true, id: "accepted" }, { status: 200, headers });
  }

  const parsed = FollowUpSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Please check your name and phone number.",
      },
      { status: 400, headers },
    );
  }

  const lead = await insertLead({
    name: parsed.data.name,
    phone: parsed.data.phone,
    interest: parsed.data.interest ?? "Quick Website Follow-Up Callback",
    source: parsed.data.source,
    message: parsed.data.interest
      ? `Requested quick follow-up regarding: ${parsed.data.interest}`
      : "Requested quick follow-up & sample deck from website popup.",
  });

  // Notify external channel if Resend/Webhook env vars are active (awaited so delivery isn't dropped).
  await deliverLeadInquiry({
    inquiry: {
      name: parsed.data.name,
      phone: parsed.data.phone,
      selectedStationIds: [],
      selectedAddonIds: [],
      message: lead.message ?? undefined,
    },
  }).catch(() => {});

  return NextResponse.json(
    {
      ok: true,
      id: lead.id,
      message: "Saved! Our studio team will message/call you shortly.",
    },
    { status: 200, headers },
  );
}
