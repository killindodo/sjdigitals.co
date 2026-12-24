import crypto from "node:crypto";
import { BRAND_CONFIG } from "../data/brand.ts";
import type { QuotationResult } from "./quotation.ts";
import { calculateQuotation, formatInrRange } from "./quotation.ts";
import type { ValidatedInquiry } from "./validation.ts";
import { normalizeTierSelections, sanitizeText } from "./validation.ts";

export type LeadDeliveryMode = "resend" | "webhook" | "dev-fallback";

export interface DeliverLeadInquiryInput {
  readonly inquiry: ValidatedInquiry;
  readonly quotation?: QuotationResult;
}

export interface DeliverLeadInquiryOptions {
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly fetchFn?: typeof fetch;
  readonly logger?: Pick<Console, "info" | "warn" | "error">;
}

export interface LeadDeliverySuccess {
  readonly ok: true;
  readonly id: string;
  readonly mode: LeadDeliveryMode;
  readonly deliveredAt: string;
  readonly quotation: QuotationResult;
}

export interface LeadDeliveryFailure {
  readonly ok: false;
  readonly id: string;
  readonly mode: Exclude<LeadDeliveryMode, "dev-fallback">;
  readonly error: string;
  readonly quotation: QuotationResult;
}

export type LeadDeliveryResult = LeadDeliverySuccess | LeadDeliveryFailure;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHeaderValue(value: string | undefined): string {
  if (!value) {
    return "";
  }
  return sanitizeText(value).replace(/[\r\n]/g, "");
}

function generateInquiryId(): string {
  const token = crypto.randomUUID().split("-")[0] ?? "00000000";
  return `SJD-${token.toUpperCase()}`;
}

function isPrivateOrLocalHostname(rawHost: string): boolean {
  let host = rawHost.replace(/^\[|\]$/g, "").toLowerCase();
  if (host.startsWith("::ffff:")) {
    host = host.slice(7);
  }
  if (
    host === "localhost" ||
    host === "::1" ||
    host === "::" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.startsWith("fc") ||
    host.startsWith("fd") ||
    host.startsWith("fe80:")
  ) {
    return true;
  }
  if (/^127\./.test(host) || /^10\./.test(host) || /^169\.254\./.test(host) || /^0\./.test(host)) {
    return true;
  }
  if (/^192\.168\./.test(host)) {
    return true;
  }
  const match100 = /^100\.(\d{1,3})\./.exec(host);
  if (match100) {
    const secondOctet = Number(match100[1]);
    if (secondOctet >= 64 && secondOctet <= 127) {
      return true;
    }
  }
  const match172 = /^172\.(\d{1,3})\./.exec(host);
  if (match172) {
    const secondOctet = Number(match172[1]);
    if (secondOctet >= 16 && secondOctet <= 31) {
      return true;
    }
  }
  return false;
}

function isSafeWebhookUrl(rawUrl: string, isProd: boolean): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "https:") {
      if (isProd && isPrivateOrLocalHostname(parsed.hostname)) {
        return false;
      }
      return true;
    }
    if (!isProd && parsed.protocol === "http:") {
      return parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    }
    return false;
  } catch {
    return false;
  }
}

export interface FormattedLeadNotification {
  readonly subject: string;
  readonly text: string;
  readonly html: string;
}

/**
 * Formats crisp plain-text and HTML lead notification content with HTML escaping.
 */
export function formatLeadNotification(
  inquiryId: string,
  inquiry: ValidatedInquiry,
  quotation: QuotationResult
): FormattedLeadNotification {
  const scopeLabel =
    quotation.lineItems.length > 0
      ? quotation.lineItems.map((item) => item.stationCode ?? "ADD-ON").join(", ")
      : "Custom Consultation";

  const subject = sanitizeHeaderValue(
    `[${inquiryId}] New ${BRAND_CONFIG.brandName} Inquiry: ${inquiry.name} (${scopeLabel})`
  );

  const clientEstimateLine =
    typeof inquiry.estimatedMinInr === "number" || typeof inquiry.estimatedMaxInr === "number"
      ? formatInrRange(
          inquiry.estimatedMinInr ?? inquiry.estimatedMaxInr ?? 0,
          inquiry.estimatedMaxInr ?? inquiry.estimatedMinInr ?? 0
        )
      : null;

  const textLines: string[] = [
    `${BRAND_CONFIG.brandName} - New Project Inquiry`,
    `Inquiry ID: ${inquiryId}`,
    `Studio City: ${BRAND_CONFIG.location.label}`,
    "",
    "Client Details",
    `Name: ${inquiry.name}`,
    `Phone / WhatsApp: ${inquiry.phone}`,
    `Email: ${inquiry.email ?? "Not provided"}`,
    `Business Name: ${inquiry.businessName ?? "Not provided"}`,
    "",
    "Authoritative Server Quotation",
  ];

  if (quotation.lineItems.length === 0) {
    textLines.push("- Selected Scope: General Studio Consultation");
  } else {
    for (const item of quotation.lineItems) {
      const prefix = item.stationCode ? `[${item.stationCode}] ` : "[Add-on] ";
      textLines.push(`- ${prefix}${item.title} (${item.tierLabel}): ${item.priceRangeLabel}`);
    }
  }

  textLines.push(`Estimated Range: ${quotation.formattedTotalRange}`);
  textLines.push(`Estimated Turnaround: ${quotation.estimatedTurnaround}`);
  if (quotation.comboDiscountApplied && quotation.indicativeComboRangeInr) {
    textLines.push(
      `Combo Adjustment Range: ${quotation.indicativeComboRangeInr.formattedRange} (${quotation.comboRule?.label ?? "Multi-station combo"})`
    );
  }
  if (clientEstimateLine) {
    textLines.push(`Client View Estimate: ${clientEstimateLine}`);
  }
  if (inquiry.message) {
    textLines.push("", "Project Brief", inquiry.message);
  }

  const lineItemsHtml =
    quotation.lineItems.length === 0
      ? `<tr><td colspan="3" style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#5A6270;">General Studio Consultation</td></tr>`
      : quotation.lineItems
          .map(
            (item) =>
              `<tr>
                <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-family:monospace;font-size:12px;color:#111318;">${escapeHtml(
                  item.stationCode ?? "ADD-ON"
                )}</td>
                <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#111318;"><strong>${escapeHtml(
                  item.title
                )}</strong><br/><span style="font-size:12px;color:#5A6270;">${escapeHtml(
                  item.tierLabel
                )}</span></td>
                <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;font-family:monospace;color:#111318;">${escapeHtml(
                  item.priceRangeLabel
                )}</td>
              </tr>`
          )
          .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px;background:#F7F7F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111318;">
  <div style="max-width:640px;margin:0 auto;background:#FFFFFF;border:1px solid rgba(17,19,24,0.1);border-radius:12px;overflow:hidden;">
    <div style="padding:20px 24px;border-bottom:1px solid rgba(17,19,24,0.08);background:#111318;color:#F7F7F5;">
      <div style="font-family:monospace;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#F59E0B;">${escapeHtml(
        BRAND_CONFIG.brandName
      )} // ${escapeHtml(inquiryId)}</div>
      <h1 style="margin:6px 0 0;font-size:20px;font-weight:600;">New Lead Inquiry</h1>
    </div>
    <div style="padding:24px;">
      <h2 style="margin:0 0 12px;font-size:14px;text-transform:uppercase;letter-spacing:0.08em;color:#5A6270;">Client Details</h2>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:14px;">
        <tr><td style="padding:6px 0;color:#5A6270;width:150px;">Name</td><td style="padding:6px 0;font-weight:600;">${escapeHtml(
          inquiry.name
        )}</td></tr>
        <tr><td style="padding:6px 0;color:#5A6270;">Phone / WhatsApp</td><td style="padding:6px 0;font-family:monospace;">${escapeHtml(
          inquiry.phone
        )}</td></tr>
        <tr><td style="padding:6px 0;color:#5A6270;">Email</td><td style="padding:6px 0;">${escapeHtml(
          inquiry.email ?? "Not provided"
        )}</td></tr>
        <tr><td style="padding:6px 0;color:#5A6270;">Business</td><td style="padding:6px 0;">${escapeHtml(
          inquiry.businessName ?? "Not provided"
        )}</td></tr>
      </table>
      <h2 style="margin:0 0 12px;font-size:14px;text-transform:uppercase;letter-spacing:0.08em;color:#5A6270;">Selected Scope & Estimate</h2>
      <table style="width:100%;border-collapse:collapse;margin-bottom:16px;font-size:13px;border:1px solid #e5e7eb;">
        <thead>
          <tr style="background:#F7F7F5;">
            <th style="padding:8px 12px;text-align:left;font-size:11px;text-transform:uppercase;color:#5A6270;">Code</th>
            <th style="padding:8px 12px;text-align:left;font-size:11px;text-transform:uppercase;color:#5A6270;">Item & Tier</th>
            <th style="padding:8px 12px;text-align:right;font-size:11px;text-transform:uppercase;color:#5A6270;">Estimate</th>
          </tr>
        </thead>
        <tbody>${lineItemsHtml}</tbody>
      </table>
      <div style="padding:12px 16px;background:#F7F7F5;border-radius:8px;font-size:14px;margin-bottom:16px;">
        <div><strong>Estimated Total:</strong> ${escapeHtml(quotation.formattedTotalRange)}</div>
        <div style="margin-top:4px;color:#5A6270;"><strong>Turnaround:</strong> ${escapeHtml(
          quotation.estimatedTurnaround
        )}</div>
        ${
          quotation.comboDiscountApplied && quotation.indicativeComboRangeInr
            ? `<div style="margin-top:4px;color:#D97706;"><strong>Studio Combo Range:</strong> ${escapeHtml(
                quotation.indicativeComboRangeInr.formattedRange
              )}</div>`
            : ""
        }
      </div>
      ${
        inquiry.message
          ? `<h2 style="margin:0 0 8px;font-size:14px;text-transform:uppercase;letter-spacing:0.08em;color:#5A6270;">Project Brief</h2>
             <p style="margin:0;padding:12px 14px;border:1px solid #e5e7eb;border-radius:8px;white-space:pre-wrap;font-size:14px;line-height:1.5;">${escapeHtml(
               inquiry.message
             )}</p>`
          : ""
      }
    </div>
  </div>
</body>
</html>`;

  return {
    subject,
    text: textLines.join("\n"),
    html,
  };
}

/**
 * Dispatches a validated studio inquiry via Resend REST API, Webhook fallback, or safe dev-mode logger.
 */
export async function deliverLeadInquiry(
  input: DeliverLeadInquiryInput,
  options: DeliverLeadInquiryOptions = {}
): Promise<LeadDeliveryResult> {
  const env = options.env ?? process.env;
  const fetchFn = options.fetchFn ?? fetch;
  const logger = options.logger ?? console;
  const isProd = env.NODE_ENV === "production";

  const quotation =
    input.quotation ??
    calculateQuotation({
      stationIds: input.inquiry.selectedStationIds,
      tierSelections: normalizeTierSelections(input.inquiry.selectedTierIds),
      addonIds: input.inquiry.selectedAddonIds,
    });

  const inquiryId = generateInquiryId();
  const deliveredAt = new Date().toISOString();
  const formatted = formatLeadNotification(inquiryId, input.inquiry, quotation);

  const resendApiKey = sanitizeHeaderValue(env.RESEND_API_KEY);
  if (resendApiKey) {
    const fromEmail =
      sanitizeHeaderValue(env.RESEND_FROM_EMAIL) ||
      `${BRAND_CONFIG.brandName} <onboarding@resend.dev>`;
    const toEmail = sanitizeHeaderValue(env.INQUIRY_TO_EMAIL) || BRAND_CONFIG.email;

    const resendPayload: Record<string, unknown> = {
      from: fromEmail,
      to: [toEmail],
      subject: formatted.subject,
      text: formatted.text,
      html: formatted.html,
    };
    if (input.inquiry.email) {
      resendPayload.reply_to = sanitizeHeaderValue(input.inquiry.email);
    }

    try {
      const response = await fetchFn("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(resendPayload),
        signal: AbortSignal.timeout(8000),
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => "");
        logger.error("[leadDelivery] Resend delivery failed", {
          id: inquiryId,
          status: response.status,
          detail: errorText.slice(0, 200),
        });
        return {
          ok: false,
          id: inquiryId,
          mode: "resend",
          error: `Resend responded with HTTP ${response.status}.`,
          quotation,
        };
      }

      const data = (await response.json().catch(() => null)) as { id?: string } | null;
      return {
        ok: true,
        id: typeof data?.id === "string" && data.id.length > 0 ? data.id : inquiryId,
        mode: "resend",
        deliveredAt,
        quotation,
      };
    } catch (error) {
      logger.error("[leadDelivery] Resend request error", {
        id: inquiryId,
        message: error instanceof Error ? error.message : "Unknown network error",
      });
      return {
        ok: false,
        id: inquiryId,
        mode: "resend",
        error: error instanceof Error ? error.message : "Resend request failed.",
        quotation,
      };
    }
  }

  const webhookUrl = sanitizeHeaderValue(env.INQUIRY_WEBHOOK_URL);
  if (webhookUrl) {
    if (!isSafeWebhookUrl(webhookUrl, isProd)) {
      logger.error("[leadDelivery] Rejected unsafe INQUIRY_WEBHOOK_URL", { id: inquiryId });
      return {
        ok: false,
        id: inquiryId,
        mode: "webhook",
        error: "Configured INQUIRY_WEBHOOK_URL must use HTTPS.",
        quotation,
      };
    }

    try {
      const response = await fetchFn(webhookUrl, {
        method: "POST",
        redirect: "manual",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: inquiryId,
          deliveredAt,
          brand: BRAND_CONFIG.brandName,
          inquiry: input.inquiry,
          quotation,
          summaryText: formatted.text,
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (!response.ok) {
        logger.error("[leadDelivery] Webhook delivery failed", {
          id: inquiryId,
          status: response.status,
        });
        return {
          ok: false,
          id: inquiryId,
          mode: "webhook",
          error: `Webhook responded with HTTP ${response.status}.`,
          quotation,
        };
      }

      return {
        ok: true,
        id: inquiryId,
        mode: "webhook",
        deliveredAt,
        quotation,
      };
    } catch (error) {
      logger.error("[leadDelivery] Webhook request error", {
        id: inquiryId,
        message: error instanceof Error ? error.message : "Unknown network error",
      });
      return {
        ok: false,
        id: inquiryId,
        mode: "webhook",
        error: error instanceof Error ? error.message : "Webhook request failed.",
        quotation,
      };
    }
  }

  // Safe fallback when neither RESEND_API_KEY nor INQUIRY_WEBHOOK_URL is configured.
  if (isProd) {
    logger.warn("[leadDelivery] No delivery provider configured; logged non-PII inquiry metadata", {
      id: inquiryId,
      mode: "dev-fallback",
      stationCount: input.inquiry.selectedStationIds.length,
      stations: input.inquiry.selectedStationIds,
      formattedTotalRange: quotation.formattedTotalRange,
      estimatedTurnaround: quotation.estimatedTurnaround,
    });
  } else {
    logger.info("[leadDelivery] Dev-mode inquiry preview (set RESEND_API_KEY for live email)", {
      id: inquiryId,
      mode: "dev-fallback",
      inquiry: input.inquiry,
      formattedTotalRange: quotation.formattedTotalRange,
      estimatedTurnaround: quotation.estimatedTurnaround,
      summary: formatted.text,
    });
  }

  return {
    ok: true,
    id: inquiryId,
    mode: "dev-fallback",
    deliveredAt,
    quotation,
  };
}
