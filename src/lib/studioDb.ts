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

// ------------------------------------------------------------------------------
// Config helper
// ------------------------------------------------------------------------------

function getSupabaseConfig(): { url: string; serviceRoleKey: string } | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey };
}

export function getActiveDbBackend(): "supabase" | "sqlite" {
  return getSupabaseConfig() ? "supabase" : "sqlite";
}

function normalizeSiteConfig(parsed: Partial<StudioSiteConfig> | null | undefined): StudioSiteConfig {
  if (!parsed || typeof parsed !== "object") return DEFAULT_SITE_CONFIG;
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
}

async function supabaseFetch(
  cfg: { url: string; serviceRoleKey: string },
  endpoint: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("apikey", cfg.serviceRoleKey);
  headers.set("Authorization", `Bearer ${cfg.serviceRoleKey}`);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(`${cfg.url}/rest/v1/${endpoint}`, {
    ...init,
    headers,
    cache: "no-store",
  });
}

// ------------------------------------------------------------------------------
// Local SQLite fallback (used for offline dev & unit tests when Supabase env unset)
// ------------------------------------------------------------------------------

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

// ------------------------------------------------------------------------------
// Row mapper shared across backends
// ------------------------------------------------------------------------------

interface RawLeadRow {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  business_name: string | null;
  interest: string | null;
  stations_json: string | string[];
  estimate_label: string | null;
  message: string | null;
  source: string;
  status: string;
  created_at: string;
}

function mapLeadRow(row: RawLeadRow): StudioLeadRecord {
  let stationIds: string[] = [];
  if (Array.isArray(row.stations_json)) {
    stationIds = row.stations_json.filter((x): x is string => typeof x === "string");
  } else {
    try {
      const parsed = JSON.parse(row.stations_json);
      if (Array.isArray(parsed)) {
        stationIds = parsed.filter((x): x is string => typeof x === "string");
      }
    } catch {
      stationIds = [];
    }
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
}

// ------------------------------------------------------------------------------
// Public async API (works identically on Supabase Postgres & local SQLite)
// ------------------------------------------------------------------------------

export async function getTotalViews(): Promise<number> {
  const sb = getSupabaseConfig();
  if (sb) {
    const res = await supabaseFetch(
      sb,
      `site_metrics?key=eq.total_views&select=value&limit=1`,
    );
    if (!res.ok) return 1;
    const rows = (await res.json()) as Array<{ value?: number | string }>;
    const val = Number(rows[0]?.value);
    return Number.isFinite(val) && val >= 1 ? val : 1;
  }

  const db = getDb();
  const row = db
    .prepare(`SELECT value FROM site_metrics WHERE key = ?`)
    .get("total_views") as { value?: number } | undefined;
  return typeof row?.value === "number" ? row.value : 1;
}

export async function incrementAndGetViews(): Promise<number> {
  const sb = getSupabaseConfig();
  if (sb) {
    const res = await supabaseFetch(sb, `rpc/increment_total_views`, {
      method: "POST",
      body: "{}",
    });
    if (res.ok) {
      const val = Number(await res.json());
      if (Number.isFinite(val) && val >= 1) return val;
    }
    return getTotalViews();
  }

  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE site_metrics SET value = value + 1, updated_at = ? WHERE key = ?`,
  ).run(now, "total_views");
  return getTotalViews();
}

export async function getSiteConfig(): Promise<StudioSiteConfig> {
  const sb = getSupabaseConfig();
  if (sb) {
    const res = await supabaseFetch(
      sb,
      `site_settings?key=eq.site_config&select=json_value&limit=1`,
    );
    if (!res.ok) return DEFAULT_SITE_CONFIG;
    const rows = (await res.json()) as Array<{ json_value?: Partial<StudioSiteConfig> | string }>;
    const raw = rows[0]?.json_value;
    if (!raw) return DEFAULT_SITE_CONFIG;
    if (typeof raw === "string") {
      try {
        return normalizeSiteConfig(JSON.parse(raw) as Partial<StudioSiteConfig>);
      } catch {
        return DEFAULT_SITE_CONFIG;
      }
    }
    return normalizeSiteConfig(raw);
  }

  const db = getDb();
  const row = db
    .prepare(`SELECT json_value FROM site_settings WHERE key = ?`)
    .get("site_config") as { json_value?: string } | undefined;

  if (!row?.json_value) return DEFAULT_SITE_CONFIG;
  try {
    return normalizeSiteConfig(JSON.parse(row.json_value) as Partial<StudioSiteConfig>);
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}

export async function updateSiteConfig(
  next: StudioSiteConfig,
): Promise<StudioSiteConfig> {
  const sb = getSupabaseConfig();
  if (sb) {
    const res = await supabaseFetch(sb, `site_settings?on_conflict=key`, {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({
        key: "site_config",
        json_value: next,
        updated_at: new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      throw new Error(`Supabase settings update failed (${res.status}).`);
    }
    return normalizeSiteConfig(next);
  }

  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO site_settings (key, json_value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET json_value = excluded.json_value, updated_at = excluded.updated_at`,
  ).run("site_config", JSON.stringify(next), now);
  return getSiteConfig();
}

export async function insertLead(input: InsertLeadInput): Promise<StudioLeadRecord> {
  const id =
    input.id ?? `SJD-${crypto.randomUUID().split("-")[0]?.toUpperCase() ?? "LEAD"}`;
  const createdAt = new Date().toISOString();
  const stationIds = [...(input.stationIds ?? [])];

  const sb = getSupabaseConfig();
  if (sb) {
    const res = await supabaseFetch(sb, `leads`, {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        id,
        name: input.name,
        phone: input.phone,
        email: input.email ?? null,
        business_name: input.businessName ?? null,
        interest: input.interest ?? null,
        stations_json: stationIds,
        estimate_label: input.estimateLabel ?? null,
        message: input.message ?? null,
        source: input.source,
        status: "new",
        created_at: createdAt,
      }),
    });
    if (!res.ok) {
      throw new Error(`Supabase lead insert failed (${res.status}).`);
    }
    const inserted = (await res.json()) as RawLeadRow[];
    if (inserted[0]) return mapLeadRow(inserted[0]);
  } else {
    const db = getDb();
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
  }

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

export async function listLeads(limit = 150): Promise<StudioLeadRecord[]> {
  const safeLimit = Math.max(1, Math.min(500, Math.floor(limit)));
  const sb = getSupabaseConfig();
  if (sb) {
    const res = await supabaseFetch(
      sb,
      `leads?select=id,name,phone,email,business_name,interest,stations_json,estimate_label,message,source,status,created_at&order=created_at.desc&limit=${safeLimit}`,
    );
    if (!res.ok) {
      throw new Error(`Supabase listLeads failed (${res.status}).`);
    }
    const rows = (await res.json()) as RawLeadRow[];
    return rows.map(mapLeadRow);
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, name, phone, email, business_name, interest, stations_json, estimate_label, message, source, status, created_at
       FROM leads
       ORDER BY created_at DESC
       LIMIT ?`,
    )
    .all(safeLimit) as unknown as RawLeadRow[];

  return rows.map(mapLeadRow);
}

export async function updateLeadStatus(id: string, status: LeadStatus): Promise<boolean> {
  const sb = getSupabaseConfig();
  if (sb) {
    const res = await supabaseFetch(
      sb,
      `leads?id=eq.${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ status }),
      },
    );
    if (!res.ok) return false;
    const rows = (await res.json()) as Array<{ id?: string }>;
    return rows.length > 0;
  }

  const db = getDb();
  const res = db
    .prepare(`UPDATE leads SET status = ? WHERE id = ?`)
    .run(status, id);
  return Number(res.changes ?? 0) > 0;
}

export async function deleteLead(id: string): Promise<boolean> {
  const sb = getSupabaseConfig();
  if (sb) {
    const res = await supabaseFetch(
      sb,
      `leads?id=eq.${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: { Prefer: "return=representation" },
      },
    );
    if (!res.ok) return false;
    const rows = (await res.json()) as Array<{ id?: string }>;
    return rows.length > 0;
  }

  const db = getDb();
  const res = db.prepare(`DELETE FROM leads WHERE id = ?`).run(id);
  return Number(res.changes ?? 0) > 0;
}

// ------------------------------------------------------------------------------
// Admin password hash override (salted scrypt — never plaintext!)
// Stored inside site_settings under key = 'admin_auth'.
// ------------------------------------------------------------------------------

export async function getAdminPasswordHash(): Promise<string | null> {
  const sb = getSupabaseConfig();
  if (sb) {
    const res = await supabaseFetch(
      sb,
      `site_settings?key=eq.admin_auth&select=json_value&limit=1`,
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{
      json_value?: { passwordHash?: string } | string;
    }>;
    const raw = rows[0]?.json_value;
    if (!raw) return null;
    const obj =
      typeof raw === "string"
        ? (JSON.parse(raw) as { passwordHash?: string })
        : raw;
    return typeof obj?.passwordHash === "string" && obj.passwordHash.startsWith("scrypt:")
      ? obj.passwordHash
      : null;
  }

  const db = getDb();
  const row = db
    .prepare(`SELECT json_value FROM site_settings WHERE key = ?`)
    .get("admin_auth") as { json_value?: string } | undefined;
  if (!row?.json_value) return null;
  try {
    const obj = JSON.parse(row.json_value) as { passwordHash?: string };
    return typeof obj?.passwordHash === "string" && obj.passwordHash.startsWith("scrypt:")
      ? obj.passwordHash
      : null;
  } catch {
    return null;
  }
}

export async function setAdminPasswordHash(passwordHash: string): Promise<void> {
  const payload = { passwordHash, updatedAt: new Date().toISOString() };
  const sb = getSupabaseConfig();
  if (sb) {
    const res = await supabaseFetch(sb, `site_settings?on_conflict=key`, {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({
        key: "admin_auth",
        json_value: payload,
        updated_at: payload.updatedAt,
      }),
    });
    if (!res.ok) {
      throw new Error(`Supabase password update failed (${res.status}).`);
    }
    return;
  }

  const db = getDb();
  db.prepare(
    `INSERT INTO site_settings (key, json_value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET json_value = excluded.json_value, updated_at = excluded.updated_at`,
  ).run("admin_auth", JSON.stringify(payload), payload.updatedAt);
}

export async function clearAdminPasswordHash(): Promise<void> {
  const sb = getSupabaseConfig();
  if (sb) {
    const res = await supabaseFetch(sb, `site_settings?key=eq.admin_auth`, {
      method: "DELETE",
    });
    if (!res.ok) {
      throw new Error(`Supabase password reset failed (${res.status}).`);
    }
    return;
  }

  const db = getDb();
  db.prepare(`DELETE FROM site_settings WHERE key = ?`).run("admin_auth");
}
