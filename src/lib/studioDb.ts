import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";

export type LeadStatus = "new" | "called" | "converted" | "archived";
export type LeadSource = "followup_popup" | "inquiry_modal" | "callback_strip";

export interface PromoBannerConfig {
  readonly enabled: boolean;
  readonly badge: string;
  readonly text: string;
  readonly ctaLabel: string;
}

export interface FollowupPopupConfig {
  readonly enabled: boolean;
  readonly delaySeconds: number;
  readonly headline: string;
  readonly subheadline: string;
}

export interface StudioSiteConfig {
  readonly promoBanner: PromoBannerConfig;
  readonly followupPopup: FollowupPopupConfig;
  readonly starterBundles: { readonly enabled: boolean };
  readonly hiddenPortfolioIds: readonly string[];
}

export interface StudioLeadRecord {
  readonly id: string;
  readonly name: string;
  readonly phone: string;
  readonly email: string | null;
  readonly businessName: string | null;
  readonly interest: string | null;
  readonly stationIds: readonly string[];
  readonly estimateLabel: string | null;
  readonly message: string | null;
  readonly source: LeadSource;
  readonly status: LeadStatus;
  readonly createdAt: string;
}

export interface InsertLeadInput {
  readonly id?: string;
  readonly name: string;
  readonly phone: string;
  readonly email?: string;
  readonly businessName?: string;
  readonly interest?: string;
  readonly stationIds?: readonly string[];
  readonly estimateLabel?: string;
  readonly message?: string;
  readonly source: LeadSource;
}

export const DEFAULT_SITE_CONFIG: StudioSiteConfig = {
  promoBanner: {
    enabled: true,
    badge: "STUDIO LAUNCH OFFER",
    text: "Book 2+ services (Website + Maps + NFC Card) for 5%-10% bundle savings and 24-48h sample previews.",
    ctaLabel: "Build Bundle",
  },
  followupPopup: {
    enabled: true,
    delaySeconds: 10,
    headline: "Get Free Samples & Pricing on Your Phone",
    subheadline:
      "Leave your name & WhatsApp number. Our Gaya studio team will send relevant work samples and a quick estimate.",
  },
  starterBundles: {
    enabled: true,
  },
  hiddenPortfolioIds: [],
};

const DB_CACHE = new Map<string, DatabaseSync>();

function resolveDbPath(): string {
  const custom = process.env.STUDIO_DB_PATH?.trim();
  if (custom) return custom;
  if (process.env.VERCEL || process.env.VERCEL_ENV) {
    return "/tmp/suryajyoti-studio.db";
  }
  return path.join(process.cwd(), "data", "studio.db");
}

function getDb(): DatabaseSync {
  const requestedPath = resolveDbPath();
  const cached = DB_CACHE.get(requestedPath);
  if (cached) return cached;

  let effectivePath = requestedPath;
  let db: DatabaseSync;
  if (requestedPath !== ":memory:") {
    try {
      fs.mkdirSync(path.dirname(requestedPath), { recursive: true });
      db = new DatabaseSync(requestedPath);
      db.exec("PRAGMA journal_mode = WAL;");
    } catch {
      effectivePath = ":memory:";
      const memFallback = DB_CACHE.get(effectivePath);
      if (memFallback) return memFallback;
      db = new DatabaseSync(effectivePath);
    }
  } else {
    db = new DatabaseSync(effectivePath);
  }

  db.exec(`
    PRAGMA busy_timeout = 3000;

    CREATE TABLE IF NOT EXISTS site_metrics (
      key TEXT PRIMARY KEY,
      value INTEGER NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      business_name TEXT,
      interest TEXT,
      stations_json TEXT NOT NULL,
      estimate_label TEXT,
      message TEXT,
      source TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      json_value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  const now = new Date().toISOString();
  db.prepare(
    `INSERT OR IGNORE INTO site_metrics (key, value, updated_at) VALUES (?, ?, ?)`,
  ).run("total_views", 1, now);

  db.prepare(
    `INSERT OR IGNORE INTO site_settings (key, json_value, updated_at) VALUES (?, ?, ?)`,
  ).run("site_config", JSON.stringify(DEFAULT_SITE_CONFIG), now);

  DB_CACHE.set(effectivePath, db);
  if (effectivePath !== requestedPath) {
    DB_CACHE.set(requestedPath, db);
  }
  return db;
}

export function getTotalViews(): number {
  const db = getDb();
  const row = db
    .prepare(`SELECT value FROM site_metrics WHERE key = ?`)
    .get("total_views") as { value?: number } | undefined;
  return typeof row?.value === "number" ? row.value : 1;
}

export function incrementAndGetViews(): number {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE site_metrics SET value = value + 1, updated_at = ? WHERE key = ?`,
  ).run(now, "total_views");
  return getTotalViews();
}

export function getSiteConfig(): StudioSiteConfig {
  const db = getDb();
  const row = db
    .prepare(`SELECT json_value FROM site_settings WHERE key = ?`)
    .get("site_config") as { json_value?: string } | undefined;

  if (!row?.json_value) return DEFAULT_SITE_CONFIG;
  try {
    const parsed = JSON.parse(row.json_value) as Partial<StudioSiteConfig>;
    return {
      promoBanner: {
        ...DEFAULT_SITE_CONFIG.promoBanner,
        ...(parsed.promoBanner ?? {}),
      },
      followupPopup: {
        ...DEFAULT_SITE_CONFIG.followupPopup,
        ...(parsed.followupPopup ?? {}),
      },
      starterBundles: {
        ...DEFAULT_SITE_CONFIG.starterBundles,
        ...(parsed.starterBundles ?? {}),
      },
      hiddenPortfolioIds: Array.isArray(parsed.hiddenPortfolioIds)
        ? parsed.hiddenPortfolioIds.filter((x): x is string => typeof x === "string")
        : [],
    };
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}

export function updateSiteConfig(
  next: StudioSiteConfig,
): StudioSiteConfig {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO site_settings (key, json_value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET json_value = excluded.json_value, updated_at = excluded.updated_at`,
  ).run("site_config", JSON.stringify(next), now);
  return getSiteConfig();
}

export function insertLead(input: InsertLeadInput): StudioLeadRecord {
  const db = getDb();
  const id =
    input.id ?? `SJD-${crypto.randomUUID().split("-")[0]?.toUpperCase() ?? "LEAD"}`;
  const createdAt = new Date().toISOString();
  const stationIds = [...(input.stationIds ?? [])];

  db.prepare(
    `INSERT INTO leads (
      id, name, phone, email, business_name, interest, stations_json, estimate_label, message, source, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.name,
    input.phone,
    input.email ?? null,
    input.businessName ?? null,
    input.interest ?? null,
    JSON.stringify(stationIds),
    input.estimateLabel ?? null,
    input.message ?? null,
    input.source,
    "new",
    createdAt,
  );

  return {
    id,
    name: input.name,
    phone: input.phone,
    email: input.email ?? null,
    businessName: input.businessName ?? null,
    interest: input.interest ?? null,
    stationIds,
    estimateLabel: input.estimateLabel ?? null,
    message: input.message ?? null,
    source: input.source,
    status: "new",
    createdAt,
  };
}

export function listLeads(limit = 150): StudioLeadRecord[] {
  const db = getDb();
  const safeLimit = Math.max(1, Math.min(500, Math.floor(limit)));
  const rows = db
    .prepare(
      `SELECT id, name, phone, email, business_name, interest, stations_json, estimate_label, message, source, status, created_at
       FROM leads
       ORDER BY created_at DESC
       LIMIT ?`,
    )
    .all(safeLimit) as Array<{
    id: string;
    name: string;
    phone: string;
    email: string | null;
    business_name: string | null;
    interest: string | null;
    stations_json: string;
    estimate_label: string | null;
    message: string | null;
    source: string;
    status: string;
    created_at: string;
  }>;

  return rows.map((row) => {
    let stationIds: string[] = [];
    try {
      const parsed = JSON.parse(row.stations_json);
      if (Array.isArray(parsed)) {
        stationIds = parsed.filter((x): x is string => typeof x === "string");
      }
    } catch {
      stationIds = [];
    }
    return {
      id: row.id,
      name: row.name,
      phone: row.phone,
      email: row.email,
      businessName: row.business_name,
      interest: row.interest,
      stationIds,
      estimateLabel: row.estimate_label,
      message: row.message,
      source: (row.source as LeadSource) || "inquiry_modal",
      status: (row.status as LeadStatus) || "new",
      createdAt: row.created_at,
    };
  });
}

export function updateLeadStatus(id: string, status: LeadStatus): boolean {
  const db = getDb();
  const res = db
    .prepare(`UPDATE leads SET status = ? WHERE id = ?`)
    .run(status, id);
  return Number(res.changes ?? 0) > 0;
}

export function deleteLead(id: string): boolean {
  const db = getDb();
  const res = db.prepare(`DELETE FROM leads WHERE id = ?`).run(id);
  return Number(res.changes ?? 0) > 0;
}
