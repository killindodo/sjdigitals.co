import type { ProductFamilyId } from "../data/services.ts";

export const ALLOWED_ANALYTICS_EVENTS = [
  "studio_station_select",
  "studio_tier_select",
  "studio_addon_toggle",
  "quotation_estimate_viewed",
  "whatsapp_cta_click",
  "inquiry_form_submit",
  "inquiry_form_success",
  "portfolio_item_view",
  "nav_cta_click",
  "blueprint_station_hover",
  "quote_copy_summary",
  "legal_page_view",
] as const;

export type StudioAnalyticsEventName = (typeof ALLOWED_ANALYTICS_EVENTS)[number];

export const ALLOWED_ANALYTICS_PARAM_KEYS = [
  "station_id",
  "service_category",
  "tier_id",
  "addon_id",
  "cta_location",
  "station_count",
  "billing_cycle",
  "quote_band",
  "portfolio_id",
] as const;

export type AllowedAnalyticsParamKey = (typeof ALLOWED_ANALYTICS_PARAM_KEYS)[number];

export const FORBIDDEN_PII_KEYS = [
  "client_name",
  "name",
  "full_name",
  "first_name",
  "last_name",
  "phone",
  "phone_number",
  "mobile",
  "whatsapp",
  "whatsapp_number",
  "whatsapp_url",
  "email",
  "email_address",
  "message",
  "note",
  "notes",
  "brief",
  "target",
  "url",
  "href",
  "ip",
  "ip_address",
  "address",
  "business_name",
  "businessname",
  "company",
  "contact",
  "user_id",
] as const;

export interface StudioAnalyticsParams {
  readonly station_id?: ProductFamilyId | string;
  readonly service_category?: string;
  readonly tier_id?: string;
  readonly addon_id?: string;
  readonly cta_location?: string;
  readonly station_count?: number;
  readonly billing_cycle?: string;
  readonly quote_band?: string;
  readonly portfolio_id?: string;
}

export type SanitizedAnalyticsParams = {
  station_id?: string;
  service_category?: string;
  tier_id?: string;
  addon_id?: string;
  cta_location?: string;
  station_count?: number;
  billing_cycle?: string;
  quote_band?: string;
  portfolio_id?: string;
};

export type GtagFn = (
  command: "event",
  eventName: string,
  params?: Record<string, string | number>
) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: GtagFn;
  }
}

const ALLOWED_EVENT_SET = new Set<string>(ALLOWED_ANALYTICS_EVENTS);
const ALLOWED_PARAM_SET = new Set<string>(ALLOWED_ANALYTICS_PARAM_KEYS);
const FORBIDDEN_PII_KEY_SET = new Set<string>(FORBIDDEN_PII_KEYS);

const PII_KEY_SUBSTRINGS = [
  "name",
  "phone",
  "mobile",
  "email",
  "message",
  "whatsapp",
  "target",
  "address",
  "contact",
] as const;

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

function isForbiddenKey(rawKey: string): boolean {
  const normalized = rawKey.trim().toLowerCase();
  if (!normalized || normalized === "ip") {
    return true;
  }
  if (FORBIDDEN_PII_KEY_SET.has(normalized)) {
    return true;
  }
  return PII_KEY_SUBSTRINGS.some((fragment) => normalized.includes(fragment));
}

function looksLikePiiValue(value: string): boolean {
  if (/\S+@\S+\.\S+/.test(value)) {
    return true;
  }
  if (/(?:https?:\/\/|wa\.me|mailto:|tel:)/i.test(value)) {
    return true;
  }
  const digitCount = value.replace(/\D/g, "").length;
  if (digitCount >= 7) {
    return true;
  }
  return false;
}

function cleanStringParam(value: string): string | null {
  const cleaned = value.replace(CONTROL_CHARS_RE, " ").replace(/\s+/g, " ").trim().slice(0, 64);
  if (!cleaned || looksLikePiiValue(cleaned)) {
    return null;
  }
  return cleaned;
}

/**
 * Checks if a raw parameter object contains any forbidden PII keys.
 */
export function hasForbiddenPiiKeys(rawParams: unknown): boolean {
  if (rawParams === null || typeof rawParams !== "object" || Array.isArray(rawParams)) {
    return false;
  }

  for (const key of Object.keys(rawParams)) {
    if (isForbiddenKey(key)) {
      return true;
    }
  }
  return false;
}

/**
 * Strictly allowlists and sanitizes analytics parameters, stripping all forbidden PII fields and PII-like values.
 */
export function sanitizeAnalyticsParams(rawParams: unknown): SanitizedAnalyticsParams {
  const sanitized: SanitizedAnalyticsParams = {};
  if (rawParams === null || typeof rawParams !== "object" || Array.isArray(rawParams)) {
    return sanitized;
  }

  for (const [rawKey, rawValue] of Object.entries(rawParams)) {
    if (isForbiddenKey(rawKey) || !ALLOWED_PARAM_SET.has(rawKey)) {
      continue;
    }

    if (rawKey === "station_count") {
      if (typeof rawValue === "number" && Number.isFinite(rawValue) && rawValue >= 0) {
        sanitized.station_count = Math.min(20, Math.round(rawValue));
      }
      continue;
    }

    if (typeof rawValue === "string") {
      const cleaned = cleanStringParam(rawValue);
      if (cleaned !== null) {
        sanitized[rawKey as Exclude<AllowedAnalyticsParamKey, "station_count">] = cleaned;
      }
    }
  }

  return sanitized;
}

export function isAllowedAnalyticsEvent(eventName: string): eventName is StudioAnalyticsEventName {
  return ALLOWED_EVENT_SET.has(eventName);
}

export interface TrackStudioEventOptions {
  readonly gtagFn?: GtagFn;
  readonly rejectOnPii?: boolean;
}

export interface TrackStudioEventResult {
  readonly dispatched: boolean;
  readonly eventName: string;
  readonly params: SanitizedAnalyticsParams;
  readonly strippedKeys: readonly string[];
}

/**
 * Dispatches an anonymous, PII-free GA4 event to `window.gtag` (or a supplied test adapter).
 */
export function trackStudioEvent(
  eventName: StudioAnalyticsEventName,
  params?: StudioAnalyticsParams | Record<string, unknown>,
  options: TrackStudioEventOptions = {}
): TrackStudioEventResult {
  const strippedKeys: string[] = [];
  if (params && typeof params === "object" && !Array.isArray(params)) {
    for (const key of Object.keys(params)) {
      if (isForbiddenKey(key) || !ALLOWED_PARAM_SET.has(key)) {
        strippedKeys.push(key);
      }
    }
  }

  const sanitized = sanitizeAnalyticsParams(params);

  if (!isAllowedAnalyticsEvent(eventName)) {
    return {
      dispatched: false,
      eventName,
      params: {},
      strippedKeys,
    };
  }

  if (options.rejectOnPii && hasForbiddenPiiKeys(params)) {
    return {
      dispatched: false,
      eventName,
      params: {},
      strippedKeys,
    };
  }

  const gtagFn =
    options.gtagFn ?? (typeof window !== "undefined" ? window.gtag : undefined);

  if (typeof gtagFn !== "function") {
    return {
      dispatched: false,
      eventName,
      params: sanitized,
      strippedKeys,
    };
  }

  const payload: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(sanitized)) {
    if (v !== undefined) {
      payload[k] = v;
    }
  }

  gtagFn("event", eventName, payload);

  return {
    dispatched: true,
    eventName,
    params: sanitized,
    strippedKeys,
  };
}
