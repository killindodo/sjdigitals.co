import { z } from "zod";
import { PRICING_TIERS, QUOTATION_ADDONS } from "../data/pricing.ts";
import type { ProductFamilyId } from "../data/services.ts";
import { PRODUCT_FAMILIES } from "../data/services.ts";

const PRODUCT_FAMILY_IDS = PRODUCT_FAMILIES.map((family) => family.id) as [
  ProductFamilyId,
  ...ProductFamilyId[],
];

const TIER_BY_ID = new Map(PRICING_TIERS.map((tier) => [tier.id, tier] as const));
const ADDON_ID_SET = new Set(QUOTATION_ADDONS.map((addon) => addon.id));

const CONTROL_CHARS_SINGLE_LINE = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const CONTROL_CHARS_MULTILINE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

export interface SanitizeTextOptions {
  readonly maxLength?: number;
  readonly preserveNewlines?: boolean;
}

/**
 * Strips control/bidi characters and normalizes whitespace safely for user input.
 */
export function sanitizeText(value: string, options: SanitizeTextOptions = {}): string {
  const { maxLength, preserveNewlines = false } = options;

  let cleaned = value;
  if (preserveNewlines) {
    cleaned = cleaned
      .replace(/\r\n?/g, "\n")
      .replace(CONTROL_CHARS_MULTILINE, "")
      .replace(/[^\S\n]+/g, " ")
      .replace(/ *\n */g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  } else {
    cleaned = cleaned
      .replace(CONTROL_CHARS_SINGLE_LINE, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  if (typeof maxLength === "number" && Number.isFinite(maxLength) && maxLength >= 0) {
    cleaned = cleaned.slice(0, Math.floor(maxLength)).trim();
  }

  return cleaned;
}

/**
 * Normalizes and validates an Indian or international phone string (10-15 digits after stripping formatting).
 */
export function normalizePhoneNumber(raw: string): string | null {
  const sanitized = sanitizeText(raw);
  if (!sanitized || !/^\+?[\d\s().-]+$/.test(sanitized)) {
    return null;
  }

  const hasLeadingPlus = sanitized.startsWith("+");
  const digits = sanitized.replace(/[\s()+-]/g, "");
  if (!/^\d{10,15}$/.test(digits)) {
    return null;
  }

  return hasLeadingPlus ? `+${digits}` : digits;
}

/**
 * Checks whether any honeypot field (`honeypot`, `website`, `companyUrl`) was populated.
 */
export function isHoneypotTriggered(payload: unknown): boolean {
  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
    return false;
  }

  const record = payload as Record<string, unknown>;
  for (const field of ["honeypot", "website", "companyUrl"] as const) {
    const val = record[field];
    if (typeof val === "string" && sanitizeText(val).length > 0) {
      return true;
    }
  }
  return false;
}

export const ProductFamilyIdSchema = z.enum(PRODUCT_FAMILY_IDS);

const TierSelectionInputSchema = z.union([
  z.record(z.string(), z.string()),
  z.array(z.string()).max(10),
]);

export const InquirySchema = z
  .object({
    name: z
      .string()
      .transform((val) => sanitizeText(val))
      .pipe(
        z
          .string()
          .min(2, "Name must be at least 2 characters.")
          .max(80, "Name must not exceed 80 characters.")
      ),
    phone: z
      .string()
      .transform((val) => sanitizeText(val))
      .refine((val) => normalizePhoneNumber(val) !== null, {
        message: "Enter a valid 10 to 15 digit phone or WhatsApp number.",
      })
      .transform((val) => normalizePhoneNumber(val) ?? val),
    email: z
      .string()
      .optional()
      .transform((val) => {
        if (val === undefined) {
          return undefined;
        }
        const cleaned = sanitizeText(val).toLowerCase();
        return cleaned.length === 0 ? undefined : cleaned;
      })
      .pipe(z.email("Enter a valid email address.").max(254, "Email is too long.").optional()),
    businessName: z
      .string()
      .optional()
      .transform((val) => {
        if (val === undefined) {
          return undefined;
        }
        const cleaned = sanitizeText(val);
        return cleaned.length === 0 ? undefined : cleaned;
      })
      .pipe(z.string().max(100, "Business name must not exceed 100 characters.").optional()),
    selectedStationIds: z
      .array(ProductFamilyIdSchema)
      .max(5, "You can select up to 5 studio stations.")
      .optional()
      .default([])
      .transform((ids) => Array.from(new Set(ids))),
    selectedTierIds: TierSelectionInputSchema.optional(),
    selectedAddonIds: z
      .array(z.string().transform((val) => sanitizeText(val)))
      .max(10, "Too many add-ons selected.")
      .optional()
      .default([])
      .superRefine((addonIds, ctx) => {
        for (const addonId of addonIds) {
          if (!ADDON_ID_SET.has(addonId)) {
            ctx.addIssue({
              code: "custom",
              message: `Unknown studio add-on: ${addonId}`,
            });
          }
        }
      })
      .transform((ids) => Array.from(new Set(ids))),
    estimatedMinInr: z
      .number()
      .finite("Estimated minimum must be a finite number.")
      .nonnegative("Estimated minimum cannot be negative.")
      .max(10_000_000, "Estimated minimum exceeds bounds.")
      .optional(),
    estimatedMaxInr: z
      .number()
      .finite("Estimated maximum must be a finite number.")
      .nonnegative("Estimated maximum cannot be negative.")
      .max(10_000_000, "Estimated maximum exceeds bounds.")
      .optional(),
    message: z
      .string()
      .optional()
      .transform((val) => {
        if (val === undefined) {
          return undefined;
        }
        const cleaned = sanitizeText(val, { preserveNewlines: true });
        return cleaned.length === 0 ? undefined : cleaned;
      })
      .pipe(z.string().max(1000, "Message must not exceed 1,000 characters.").optional()),
    honeypot: z.string().max(500).optional(),
    website: z.string().max(500).optional(),
    companyUrl: z.string().max(500).optional(),
  })
  .superRefine((data, ctx) => {
    if (
      typeof data.estimatedMinInr === "number" &&
      typeof data.estimatedMaxInr === "number" &&
      data.estimatedMaxInr < data.estimatedMinInr
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["estimatedMaxInr"],
        message: "Estimated maximum cannot be less than estimated minimum.",
      });
    }

    if (data.selectedTierIds !== undefined) {
      if (Array.isArray(data.selectedTierIds)) {
        for (const rawTierId of data.selectedTierIds) {
          const tierId = sanitizeText(rawTierId);
          if (!TIER_BY_ID.has(tierId)) {
            ctx.addIssue({
              code: "custom",
              path: ["selectedTierIds"],
              message: `Unknown pricing tier: ${tierId}`,
            });
          }
        }
      } else {
        const familySet = new Set<string>(PRODUCT_FAMILY_IDS);
        for (const [familyKey, rawTierId] of Object.entries(data.selectedTierIds)) {
          if (!familySet.has(familyKey)) {
            ctx.addIssue({
              code: "custom",
              path: ["selectedTierIds", familyKey],
              message: `Unknown product family: ${familyKey}`,
            });
            continue;
          }
          const tierId = sanitizeText(rawTierId);
          const tier = TIER_BY_ID.get(tierId);
          if (!tier || tier.familyId !== familyKey) {
            ctx.addIssue({
              code: "custom",
              path: ["selectedTierIds", familyKey],
              message: `Invalid pricing tier "${tierId}" for station "${familyKey}".`,
            });
          }
        }
      }
    }
  });

export type InquiryInput = z.input<typeof InquirySchema>;
export type ValidatedInquiry = z.output<typeof InquirySchema>;

/**
 * Normalizes either a record or array of pricing tier IDs into a family-keyed selection map.
 */
export function normalizeTierSelections(
  selectedTierIds?: ValidatedInquiry["selectedTierIds"]
): Partial<Record<ProductFamilyId, string>> {
  const result: Partial<Record<ProductFamilyId, string>> = {};
  if (!selectedTierIds) {
    return result;
  }

  if (Array.isArray(selectedTierIds)) {
    for (const rawTierId of selectedTierIds) {
      const tier = TIER_BY_ID.get(sanitizeText(rawTierId));
      if (tier) {
        result[tier.familyId] = tier.id;
      }
    }
    return result;
  }

  for (const [familyKey, rawTierId] of Object.entries(selectedTierIds)) {
    const tier = TIER_BY_ID.get(sanitizeText(rawTierId));
    if (tier && tier.familyId === familyKey) {
      result[tier.familyId] = tier.id;
    }
  }
  return result;
}

export type ParseInquiryResult =
  | {
      readonly ok: true;
      readonly isBotTrap: boolean;
      readonly data: ValidatedInquiry;
    }
  | {
      readonly ok: false;
      readonly isBotTrap: boolean;
      readonly error: string;
      readonly fieldErrors: Record<string, string[]>;
    };

/**
 * Validates and sanitizes an unknown inquiry payload, identifying honeypot bot traps cleanly.
 */
export function parseInquiryPayload(input: unknown): ParseInquiryResult {
  const isBotTrap = isHoneypotTriggered(input);

  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    return {
      ok: false,
      isBotTrap,
      error: "Inquiry payload must be a JSON object.",
      fieldErrors: { _root: ["Inquiry payload must be a JSON object."] },
    };
  }

  const parsed = InquirySchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
      if (!fieldErrors[key]) {
        fieldErrors[key] = [];
      }
      fieldErrors[key].push(issue.message);
    }

    return {
      ok: false,
      isBotTrap,
      error: parsed.error.issues[0]?.message ?? "Invalid inquiry details.",
      fieldErrors,
    };
  }

  return {
    ok: true,
    isBotTrap,
    data: parsed.data,
  };
}
