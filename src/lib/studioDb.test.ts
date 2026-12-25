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
  clearAdminPasswordHash,
  deleteLead,
  getAdminPasswordHash,
  getSiteConfig,
  getTotalViews,
  incrementAndGetViews,
  insertLead,
  listLeads,
  setAdminPasswordHash,
  updateLeadStatus,
  updateSiteConfig,
} = await import("./studioDb.ts");

const {
  createAdminSessionToken,
  hashAdminPasscode,
  verifyAdminPasscode,
  verifyAdminSessionToken,
  verifyHashedPasscode,
  verifyPasscodeAgainstSource,
} = await import("./adminAuth.ts");

after(() => {
  fs.rmSync(TEMP_DIR, { recursive: true, force: true });
});

describe("SQLite studio persistence & owner admin auth", () => {
  it("increments and reads live view counts atomically", async () => {
    const initial = await getTotalViews();
    assert.equal(initial >= 1, true);
    const next = await incrementAndGetViews();
    assert.equal(next, initial + 1);
  });

  it("inserts, lists, updates status, and deletes follow-up leads safely", async () => {
    const lead = await insertLead({
      name: "Aarav Kumar",
      phone: "9876543210",
      interest: "NFC Smart Card + Website",
      source: "followup_popup",
    });

    assert.ok(lead.id.startsWith("SJD-"));
    const rows = await listLeads(10);
    assert.equal(rows.some((r) => r.id === lead.id && r.status === "new"), true);

    assert.equal(await updateLeadStatus(lead.id, "called"), true);
    const updated = (await listLeads(10)).find((r) => r.id === lead.id);
    assert.equal(updated?.status, "called");

    assert.equal(await deleteLead(lead.id), true);
    assert.equal(
      (await listLeads(10)).some((r) => r.id === lead.id),
      false,
    );
  });

  it("saves and restores live owner site settings", async () => {
    const initial = await getSiteConfig();
    assert.equal(initial.followupPopup.enabled, true);

    const saved = await updateSiteConfig({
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

  it("hashes, overrides, verifies, and resets custom admin password safely", async () => {
    assert.equal(await getAdminPasswordHash(), null);
    assert.equal(verifyPasscodeAgainstSource("TestPasscode#99", null), true);

    const hash = hashAdminPasscode("NewStrong#Pass2026");
    assert.ok(hash.startsWith("scrypt:"));
    assert.equal(hash.includes("NewStrong#Pass2026"), false);
    assert.equal(verifyHashedPasscode("NewStrong#Pass2026", hash), true);
    assert.equal(verifyHashedPasscode("TestPasscode#99", hash), false);

    await setAdminPasswordHash(hash);
    const stored = await getAdminPasswordHash();
    assert.equal(stored, hash);
    assert.equal(verifyPasscodeAgainstSource("NewStrong#Pass2026", stored), true);
    assert.equal(verifyPasscodeAgainstSource("TestPasscode#99", stored), false);

    await clearAdminPasswordHash();
    assert.equal(await getAdminPasswordHash(), null);
    assert.equal(verifyPasscodeAgainstSource("TestPasscode#99", null), true);
  });
});
