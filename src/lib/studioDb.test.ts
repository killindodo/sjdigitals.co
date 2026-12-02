import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const TEMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "sjd-db-test-"));
process.env.STUDIO_DB_PATH = path.join(TEMP_DIR, "test.db");
process.env.STUDIO_ADMIN_PASSCODE = "TestPasscode#99";
process.env.STUDIO_SESSION_SECRET = "test-session-secret-0123456789abcdef";

const {
  deleteLead,
  getSiteConfig,
  getTotalViews,
  incrementAndGetViews,
  insertLead,
  listLeads,
  updateLeadStatus,
  updateSiteConfig,
} = await import("./studioDb.ts");

const {
  createAdminSessionToken,
  verifyAdminPasscode,
  verifyAdminSessionToken,
} = await import("./adminAuth.ts");

after(() => {
  fs.rmSync(TEMP_DIR, { recursive: true, force: true });
});

describe("SQLite studio persistence & owner admin auth", () => {
  it("increments and reads live view counts atomically", () => {
    const initial = getTotalViews();
    assert.equal(initial >= 1, true);
    const next = incrementAndGetViews();
    assert.equal(next, initial + 1);
  });

  it("inserts, lists, updates status, and deletes follow-up leads safely", () => {
    const lead = insertLead({
      name: "Aarav Kumar",
      phone: "9876543210",
      interest: "NFC Smart Card + Website",
      source: "followup_popup",
    });

    assert.ok(lead.id.startsWith("SJD-"));
    const rows = listLeads(10);
    assert.equal(rows.some((r) => r.id === lead.id && r.status === "new"), true);

    assert.equal(updateLeadStatus(lead.id, "called"), true);
    const updated = listLeads(10).find((r) => r.id === lead.id);
    assert.equal(updated?.status, "called");

    assert.equal(deleteLead(lead.id), true);
    assert.equal(
      listLeads(10).some((r) => r.id === lead.id),
      false,
    );
  });

  it("saves and restores live owner site settings", () => {
    const initial = getSiteConfig();
    assert.equal(initial.followupPopup.enabled, true);

    const saved = updateSiteConfig({
      ...initial,
      promoBanner: {
        enabled: true,
        badge: "MONSOON OFFER",
        text: "Custom website + free Google Business Profile setup.",
        ctaLabel: "Claim Offer",
      },
      hiddenPortfolioIds: ["engineering-portfolio"],
    });

    assert.equal(saved.promoBanner.badge, "MONSOON OFFER");
    assert.deepEqual(saved.hiddenPortfolioIds, ["engineering-portfolio"]);
  });

  it("verifies constant-time admin passcode and signed HMAC session tokens", () => {
    assert.equal(verifyAdminPasscode("TestPasscode#99"), true);
    assert.equal(verifyAdminPasscode("wrong-pass"), false);

    const token = createAdminSessionToken(1_000_000);
    assert.ok(token);
    assert.equal(verifyAdminSessionToken(token, 1_000_100), true);
    assert.equal(verifyAdminSessionToken(token, 1_000_000 + 90_000), false);
    assert.equal(verifyAdminSessionToken(`${token}tamper`, 1_000_100), false);
  });
});
