import crypto from "node:crypto";

export const ADMIN_COOKIE_NAME = "sj_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

function sha256Buffer(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

function getSigningSecret(): string | null {
  const explicit = process.env.STUDIO_SESSION_SECRET?.trim();
  if (explicit && explicit.length >= 16) return explicit;

  // Never silently derive session keys from the passcode in production.
  if (process.env.NODE_ENV === "production") return null;

  const passcode = process.env.STUDIO_ADMIN_PASSCODE?.trim();
  if (passcode) {
    return crypto
      .createHash("sha256")
      .update(`sjd-session-derived:${passcode}`, "utf8")
      .digest("hex");
  }
  return null;
}

export function isAdminConfigured(): boolean {
  return Boolean(process.env.STUDIO_ADMIN_PASSCODE?.trim());
}

export function verifyAdminPasscode(candidate: string): boolean {
  const expected = process.env.STUDIO_ADMIN_PASSCODE?.trim();
  if (!expected || !candidate) return false;
  return crypto.timingSafeEqual(sha256Buffer(candidate), sha256Buffer(expected));
}

/**
 * Generates a salted scrypt hash suitable for storing in Postgres/SQLite.
 * Format: scrypt:<saltHex>:<derivedHex>
 */
export function hashAdminPasscode(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyHashedPasscode(candidate: string, storedHash: string): boolean {
  if (!candidate || !storedHash) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hex] = parts;
  if (!salt || !hex) return false;
  try {
    const derived = crypto.scryptSync(candidate, salt, 64);
    const expected = Buffer.from(hex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function verifyPasscodeAgainstSource(
  candidate: string,
  storedHash: string | null | undefined,
): boolean {
  if (storedHash) return verifyHashedPasscode(candidate, storedHash);
  return verifyAdminPasscode(candidate);
}

export function createAdminSessionToken(nowSec = Math.floor(Date.now() / 1000)): string | null {
  const secret = getSigningSecret();
  if (!secret) return null;

  const payload = Buffer.from(
    JSON.stringify({
      role: "studio_owner",
      exp: nowSec + SESSION_TTL_SECONDS,
    }),
    "utf8",
  ).toString("base64url");

  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("base64url");

  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string | null | undefined,
  nowSec = Math.floor(Date.now() / 1000),
): boolean {
  if (!token || typeof token !== "string") return false;
  const secret = getSigningSecret();
  if (!secret) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, providedSig] = parts;
  if (!payload || !providedSig) return false;

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("base64url");

  const sigA = Buffer.from(providedSig, "utf8");
  const sigB = Buffer.from(expectedSig, "utf8");
  if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) {
    return false;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { role?: string; exp?: number };
    return (
      decoded.role === "studio_owner" &&
      typeof decoded.exp === "number" &&
      decoded.exp > nowSec
    );
  } catch {
    return false;
  }
}

function readCookieFromHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const eqIdx = part.indexOf("=");
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(eqIdx + 1).trim());
    }
  }
  return null;
}

export function isRequestAdminAuthorized(request: Request): boolean {
  const token = readCookieFromHeader(request.headers.get("cookie"), ADMIN_COOKIE_NAME);
  return verifyAdminSessionToken(token);
}

/**
 * Defense-in-depth CSRF check: when a browser sends an Origin header on
 * state-changing admin requests, require it to match the request host.
 */
export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  const hostHeader =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host")?.trim();
  if (!hostHeader) return false;

  try {
    const originHost = new URL(origin).host.toLowerCase();
    return originHost === hostHeader.toLowerCase();
  } catch {
    return false;
  }
}

export function buildAdminSessionCookieHeader(
  token: string,
  isHttps: boolean,
  maxAgeSeconds = SESSION_TTL_SECONDS,
): string {
  const parts = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) {
    parts.push("Secure");
  }
  return parts.join("; ");
}
