import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  InquirySchema,
  isHoneypotTriggered,
  normalizePhoneNumber,
  normalizeTierSelections,
  parseInquiryPayload,
  sanitizeText,
} from "./validation.ts";
import { createRateLimiter, extractClientIp } from "./rateLimit.ts";
import { deliverLeadInquiry, formatLeadNotification } from "./leadDelivery.ts";
import { calculateQuotation } from "./quotation.ts";

describe("sanitizeText & phone normalization", () => {
  it("strips control characters and normalizes single-line and multi-line text", () => {
    assert.equal(sanitizeText("  Surya\u0000\r\n  Studio \u202E "), "Surya Studio");
    assert.equal(
      sanitizeText("Line 1  \r\n\r\n\r\n\tLine 2\u0007", { preserveNewlines: true }),
      "Line 1\n\nLine 2"
    );
    assert.equal(sanitizeText("abcdefghij", { maxLength: 5 }), "abcde");
  });

  it("validates and normalizes Indian and international phone numbers", () => {
    assert.equal(normalizePhoneNumber("+91 70041-85301"), "+917004185301");
    assert.equal(normalizePhoneNumber("98765 43210"), "9876543210");
    assert.equal(normalizePhoneNumber("+44 (20) 7946-0958"), "+442079460958");

    assert.equal(normalizePhoneNumber("12345"), null);
    assert.equal(normalizePhoneNumber("98765abcde"), null);
    assert.equal(normalizePhoneNumber("+1234567890123456"), null);
  });
});

describe("InquirySchema & parseInquiryPayload", () => {
  it("accepts a minimal valid inquiry and defaults stations/addons to empty arrays", () => {
    const result = parseInquiryPayload({
      name: "  Aarav   Sharma ",
      phone: "+91 98765-43210",
      email: "   ",
      businessName: "",
    });

    assert.equal(result.ok, true);
    assert.equal(result.isBotTrap, false);
    if (result.ok) {
      assert.equal(result.data.name, "Aarav Sharma");
      assert.equal(result.data.phone, "+919876543210");
      assert.equal(result.data.email, undefined);
      assert.equal(result.data.businessName, undefined);
      assert.deepEqual(result.data.selectedStationIds, []);
      assert.deepEqual(result.data.selectedAddonIds, []);
    }
  });

  it("accepts full inquiry with stations, tier record or array, add-ons, and estimates", () => {
    const recordInput = parseInquiryPayload({
      name: "Priya Verma",
      phone: "7004185301",
      email: "Priya@Example.COM ",
      businessName: "Verma Sweets & Cafe",
      selectedStationIds: ["web-digital-menus", "nfc-smart-cards", "web-digital-menus"],
      selectedTierIds: {
        "web-digital-menus": "web-qr-menu",
        "nfc-smart-cards": "nfc-review-bundle",
      },
      selectedAddonIds: ["priority-24h-express", "priority-24h-express"],
      estimatedMinInr: 4999,
      estimatedMaxInr: 10499,
      message: "Need menu QR standees\nfor 12 tables.",
    });

    assert.equal(recordInput.ok, true);
    if (recordInput.ok) {
      assert.equal(recordInput.data.email, "priya@example.com");
      assert.deepEqual(recordInput.data.selectedStationIds, [
        "web-digital-menus",
        "nfc-smart-cards",
      ]);
      assert.deepEqual(recordInput.data.selectedAddonIds, ["priority-24h-express"]);
      assert.deepEqual(normalizeTierSelections(recordInput.data.selectedTierIds), {
        "web-digital-menus": "web-qr-menu",
        "nfc-smart-cards": "nfc-review-bundle",
      });
    }

    const arrayTierInput = InquirySchema.safeParse({
      name: "Rohit Kumar",
      phone: "9988776655",
      selectedStationIds: ["local-growth-listings"],
      selectedTierIds: ["gbp-annual"],
    });
    assert.equal(arrayTierInput.success, true);
    if (arrayTierInput.success) {
      assert.deepEqual(normalizeTierSelections(arrayTierInput.data.selectedTierIds), {
        "local-growth-listings": "gbp-annual",
      });
    }
  });

  it("rejects invalid fields, unknown stations, mismatched tiers, and inverted estimates", () => {
    const badName = parseInquiryPayload({ name: "A", phone: "9876543210" });
    assert.equal(badName.ok, false);

    const badPhone = parseInquiryPayload({ name: "Valid Name", phone: "123" });
    assert.equal(badPhone.ok, false);

    const badEmail = parseInquiryPayload({
      name: "Valid Name",
      phone: "9876543210",
      email: "not-an-email",
    });
    assert.equal(badEmail.ok, false);

    const badStation = parseInquiryPayload({
      name: "Valid Name",
      phone: "9876543210",
      selectedStationIds: ["unknown-station"],
    });
    assert.equal(badStation.ok, false);

    const mismatchedTier = parseInquiryPayload({
      name: "Valid Name",
      phone: "9876543210",
      selectedStationIds: ["nfc-smart-cards"],
      selectedTierIds: { "nfc-smart-cards": "gbp-annual" },
    });
    assert.equal(mismatchedTier.ok, false);

    const invertedEstimate = parseInquiryPayload({
      name: "Valid Name",
      phone: "9876543210",
      estimatedMinInr: 10000,
      estimatedMaxInr: 5000,
    });
    assert.equal(invertedEstimate.ok, false);

    const infiniteEstimate = parseInquiryPayload({
      name: "Valid Name",
      phone: "9876543210",
      estimatedMinInr: Number.POSITIVE_INFINITY,
    });
    assert.equal(infiniteEstimate.ok, false);
  });

  it("flags honeypot, website, and companyUrl bot traps cleanly", () => {
    assert.equal(isHoneypotTriggered({ honeypot: "" }), false);
    assert.equal(isHoneypotTriggered({ website: "   " }), false);
    assert.equal(isHoneypotTriggered({ website: "https://spam.example" }), true);
    assert.equal(isHoneypotTriggered({ companyUrl: "http://bot.local" }), true);

    const trapped = parseInquiryPayload({
      name: "Bot Name",
      phone: "9876543210",
      honeypot: "https://bot-trap.example",
    });
    assert.equal(trapped.ok, true);
    assert.equal(trapped.isBotTrap, true);
  });
});

describe("Rate limiter & IP extraction", () => {
  it("extracts client IP safely from x-forwarded-for and x-real-ip", () => {
    const h1 = new Headers({ "x-forwarded-for": "203.0.113.10, 10.0.0.1" });
    assert.equal(extractClientIp(h1), "203.0.113.10");

    const h2 = new Headers({ "x-real-ip": "[2001:db8::1]:443" });
    assert.equal(extractClientIp(h2), "2001:db8::1");

    const h3 = new Headers({ "x-forwarded-for": "bad<script>ip" });
    assert.equal(extractClientIp(h3), "unknown");

    assert.equal(extractClientIp(new Headers()), "unknown");
  });

  it("enforces sliding-window limit, blocks over threshold, resets after window, and prunes stale entries", () => {
    const limiter = createRateLimiter({ maxRequests: 3, windowMs: 60_000, maxEntries: 20 });
    const t0 = 1_000_000;

    assert.equal(limiter.check("1.2.3.4", t0).allowed, true);
    assert.equal(limiter.check("1.2.3.4", t0 + 1000).remaining, 1);
    assert.equal(limiter.check("1.2.3.4", t0 + 2000).remaining, 0);

    const blocked = limiter.check("1.2.3.4", t0 + 3000);
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.remaining, 0);
    assert.equal(blocked.retryAfterSeconds, 57);

    // Different IP remains unaffected
    assert.equal(limiter.check("5.6.7.8", t0 + 3000).allowed, true);

    // After oldest timestamp ages out of 60s window, request is allowed again
    const afterWindow = limiter.check("1.2.3.4", t0 + 60_001);
    assert.equal(afterWindow.allowed, true);

    // Pruning stale entries drops expired buckets
    const pruned = limiter.prune(t0 + 200_000);
    assert.equal(pruned, 2);
    assert.equal(limiter.size(), 0);
  });
});

describe("Lead delivery adapter", () => {
  const sampleInquiry = (() => {
    const parsed = parseInquiryPayload({
      name: "Kiran <script>alert(1)</script>",
      phone: "+91 70041 85301",
      email: "kiran@example.com",
      businessName: "Gaya Heritage Inn",
      selectedStationIds: ["web-digital-menus", "local-growth-listings"],
      selectedTierIds: { "local-growth-listings": "gbp-setup" },
      selectedAddonIds: ["priority-24h-express"],
      message: "Looking for site & maps setup.",
    });
    assert.equal(parsed.ok, true);
    if (!parsed.ok) {
      throw new Error("Expected valid fixture");
    }
    return parsed.data;
  })();

  it("HTML-escapes client inputs in email markup and contains zero emojis", () => {
    const quotation = calculateQuotation({
      stationIds: sampleInquiry.selectedStationIds,
      tierSelections: normalizeTierSelections(sampleInquiry.selectedTierIds),
      addonIds: sampleInquiry.selectedAddonIds,
    });
    const formatted = formatLeadNotification("SJD-TEST1", sampleInquiry, quotation);
    assert.equal(formatted.html.includes("<script>"), false);
    assert.equal(formatted.html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"), true);
    assert.equal(/\p{Extended_Pictographic}/u.test(formatted.text), false);
    assert.equal(/\p{Extended_Pictographic}/u.test(formatted.html), false);
  });

  it("uses safe dev-mode logger fallback when no provider env vars are set", async () => {
    const infoLogs: unknown[][] = [];
    const warnLogs: unknown[][] = [];
    const mockLogger = {
      info: (...args: unknown[]) => infoLogs.push(args),
      warn: (...args: unknown[]) => warnLogs.push(args),
      error: () => {},
    };

    const devResult = await deliverLeadInquiry(
      { inquiry: sampleInquiry },
      { env: { NODE_ENV: "development" }, logger: mockLogger }
    );
    assert.equal(devResult.ok, true);
    assert.equal(devResult.mode, "dev-fallback");
    assert.equal(infoLogs.length, 1);

    const prodFallbackResult = await deliverLeadInquiry(
      { inquiry: sampleInquiry },
      { env: { NODE_ENV: "production" }, logger: mockLogger }
    );
    assert.equal(prodFallbackResult.ok, true);
    assert.equal(prodFallbackResult.mode, "dev-fallback");
    assert.equal(warnLogs.length, 1);
    const prodSerialized = JSON.stringify(warnLogs[0]);
    assert.equal(prodSerialized.includes("7004185301"), false);
    assert.equal(prodSerialized.includes("kiran@example.com"), false);
  });

  it("delivers via Resend API when RESEND_API_KEY is configured and reports provider errors cleanly", async () => {
    let capturedUrl = "";
    let capturedAuth = "";

    const okFetch = (async (url: string | URL | Request, init?: RequestInit) => {
      capturedUrl = String(url);
      capturedAuth = String((init?.headers as Record<string, string>)?.Authorization ?? "");
      return new Response(JSON.stringify({ id: "resend_123" }), { status: 200 });
    }) as typeof fetch;

    const okResult = await deliverLeadInquiry(
      { inquiry: sampleInquiry },
      {
        env: { NODE_ENV: "production", RESEND_API_KEY: "re_test_key" },
        fetchFn: okFetch,
        logger: { info: () => {}, warn: () => {}, error: () => {} },
      }
    );

    assert.equal(okResult.ok, true);
    assert.equal(okResult.mode, "resend");
    assert.equal(okResult.id, "resend_123");
    assert.equal(capturedUrl, "https://api.resend.com/emails");
    assert.equal(capturedAuth, "Bearer re_test_key");

    const failFetch = (async () =>
      new Response("Unauthorized", { status: 401 })) as typeof fetch;

    const failResult = await deliverLeadInquiry(
      { inquiry: sampleInquiry },
      {
        env: { NODE_ENV: "production", RESEND_API_KEY: "re_bad_key" },
        fetchFn: failFetch,
        logger: { info: () => {}, warn: () => {}, error: () => {} },
      }
    );

    assert.equal(failResult.ok, false);
    assert.equal(failResult.mode, "resend");
  });

  it("delivers via HTTPS webhook when INQUIRY_WEBHOOK_URL is configured and rejects unsafe HTTP URLs in production", async () => {
    const webhookOkFetch = (async () =>
      new Response(JSON.stringify({ received: true }), { status: 202 })) as typeof fetch;

    const okResult = await deliverLeadInquiry(
      { inquiry: sampleInquiry },
      {
        env: {
          NODE_ENV: "production",
          INQUIRY_WEBHOOK_URL: "https://hooks.example.com/leads",
        },
        fetchFn: webhookOkFetch,
        logger: { info: () => {}, warn: () => {}, error: () => {} },
      }
    );

    assert.equal(okResult.ok, true);
    assert.equal(okResult.mode, "webhook");

    const unsafeResult = await deliverLeadInquiry(
      { inquiry: sampleInquiry },
      {
        env: {
          NODE_ENV: "production",
          INQUIRY_WEBHOOK_URL: "http://insecure.example.com/leads",
        },
        fetchFn: webhookOkFetch,
        logger: { info: () => {}, warn: () => {}, error: () => {} },
      }
    );

    assert.equal(unsafeResult.ok, false);
    assert.equal(unsafeResult.mode, "webhook");

    const ssrfResult = await deliverLeadInquiry(
      { inquiry: sampleInquiry },
      {
        env: {
          NODE_ENV: "production",
          INQUIRY_WEBHOOK_URL: "https://169.254.169.254/latest/meta-data",
        },
        fetchFn: webhookOkFetch,
        logger: { info: () => {}, warn: () => {}, error: () => {} },
      }
    );

    assert.equal(ssrfResult.ok, false);
    assert.equal(ssrfResult.mode, "webhook");
  });
});
