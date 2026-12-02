import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  hasForbiddenPiiKeys,
  sanitizeAnalyticsParams,
  trackStudioEvent,
} from "./analytics.ts";

describe("PII-free analytics sanitization & dispatch", () => {
  it("retains strictly allowlisted anonymous studio parameters", () => {
    const clean = sanitizeAnalyticsParams({
      station_id: "web-digital-menus",
      service_category: "qr-code-digital-menu",
      tier_id: "web-qr-menu",
      addon_id: "priority-24h-express",
      cta_location: "spec-hud",
      station_count: 2,
      billing_cycle: "one-time",
    });

    assert.deepEqual(clean, {
      station_id: "web-digital-menus",
      service_category: "qr-code-digital-menu",
      tier_id: "web-qr-menu",
      addon_id: "priority-24h-express",
      cta_location: "spec-hud",
      station_count: 2,
      billing_cycle: "one-time",
    });
  });

  it("strips forbidden PII keys and arbitrary unapproved keys", () => {
    const raw = {
      station_id: "nfc-smart-cards",
      cta_location: "hero-banner",
      station_count: 1,
      client_name: "Surya Pratap",
      name: "Surya",
      phone: "+91 7004185301",
      email: "user@example.com",
      message: "Call me back urgently",
      target: "https://wa.me/917004185301",
      whatsapp_url: "https://wa.me/917004185301?text=hello",
      ip: "203.0.113.5",
      custom_unknown_field: "ignored",
    };

    assert.equal(hasForbiddenPiiKeys(raw), true);

    const sanitized = sanitizeAnalyticsParams(raw);
    assert.deepEqual(sanitized, {
      station_id: "nfc-smart-cards",
      cta_location: "hero-banner",
      station_count: 1,
    });

    for (const forbidden of [
      "client_name",
      "name",
      "phone",
      "email",
      "message",
      "target",
      "whatsapp_url",
      "ip",
      "custom_unknown_field",
    ]) {
      assert.equal(forbidden in sanitized, false);
    }
  });

  it("strips PII-shaped values even when placed inside allowlisted keys", () => {
    const sanitized = sanitizeAnalyticsParams({
      station_id: "lead@example.com",
      tier_id: "9876543210",
      cta_location: "https://wa.me/917004185301",
      service_category: "brand-print-identity",
      station_count: Number.NaN,
    });

    assert.deepEqual(sanitized, {
      service_category: "brand-print-identity",
    });
  });

  it("dispatches clean events via trackStudioEvent without ever passing PII to gtag", () => {
    const calls: Array<{
      command: string;
      eventName: string;
      params?: Record<string, string | number>;
    }> = [];

    const mockGtag = (
      command: "event",
      eventName: string,
      params?: Record<string, string | number>
    ) => {
      calls.push({ command, eventName, params });
    };

    const result = trackStudioEvent(
      "whatsapp_cta_click",
      {
        station_id: "local-growth-listings",
        cta_location: "quotation-drawer",
        station_count: 2,
        client_name: "Hidden Client",
        phone: "9876543210",
        email: "hidden@example.com",
        message: "Secret brief",
        target: "https://wa.me/917004185301",
      },
      { gtagFn: mockGtag }
    );

    assert.equal(result.dispatched, true);
    assert.deepEqual(result.params, {
      station_id: "local-growth-listings",
      cta_location: "quotation-drawer",
      station_count: 2,
    });
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0], {
      command: "event",
      eventName: "whatsapp_cta_click",
      params: {
        station_id: "local-growth-listings",
        cta_location: "quotation-drawer",
        station_count: 2,
      },
    });
  });

  it("rejects unknown event names and supports rejectOnPii strict mode", () => {
    let dispatchedCount = 0;
    const mockGtag = () => {
      dispatchedCount += 1;
    };

    const badEvent = trackStudioEvent(
      // @ts-expect-error testing disallowed runtime event name
      "custom_pii_dump",
      { station_id: "nfc-smart-cards" },
      { gtagFn: mockGtag }
    );
    assert.equal(badEvent.dispatched, false);

    const strictRejected = trackStudioEvent(
      "inquiry_form_submit",
      { station_id: "nfc-smart-cards", email: "user@example.com" },
      { gtagFn: mockGtag, rejectOnPii: true }
    );
    assert.equal(strictRejected.dispatched, false);
    assert.equal(dispatchedCount, 0);
  });
});
