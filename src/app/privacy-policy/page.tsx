import type { Metadata } from "next";
import Link from "next/link";
import { BRAND_CONFIG } from "@/data/brand";
import { CookiePreferencesButton } from "@/components/legal/CookieConsent";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `Privacy Policy for ${BRAND_CONFIG.brandName}, operated by ${BRAND_CONFIG.legalEntity} in ${BRAND_CONFIG.location.label}. Learn how inquiry data and PII-free analytics are handled.`,
  alternates: {
    canonical: "/privacy-policy",
  },
};

const LAST_UPDATED_LABEL = "December 2, 2026";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-apple-discover text-graphite flex flex-col">
      <header className="border-b border-graphite/10 bg-white/55 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-5 gap-y-2 px-4 sm:px-6 py-3">
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-2.5 rounded-lg text-sm font-medium text-graphite hover:text-amber-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
          >
            <span className="inline-block h-2 w-2 rounded-full bg-solar" aria-hidden="true" />
            <span className="font-sans font-semibold tracking-tight">
              {BRAND_CONFIG.brandName}
            </span>
          </Link>
          <nav aria-label="Legal navigation" className="flex flex-wrap items-center gap-4 text-sm">
            <Link
              href="/"
              className="inline-flex min-h-[40px] items-center rounded-lg text-slate-text hover:text-graphite transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              Studio Home
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-[40px] items-center rounded-lg text-slate-text hover:text-graphite transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              Terms of Service
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-12 md:py-16">
        <article className="glass-surface rounded-2xl p-7 md:p-12 shadow-sm">
          <div className="mb-8 border-b border-graphite/10 pb-8">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-slate-text mb-3">
              Legal &amp; Data Governance // Effective {LAST_UPDATED_LABEL}
            </p>
            <h1 className="font-sans text-3xl md:text-4xl font-semibold tracking-tight text-graphite mb-4">
              Privacy Policy
            </h1>
            <p className="text-base leading-relaxed text-slate-text">
              This Privacy Policy describes how{" "}
              <strong className="font-medium text-graphite">{BRAND_CONFIG.brandName}</strong>, a
              digital services studio operated by{" "}
              <strong className="font-medium text-graphite">{BRAND_CONFIG.legalEntity}</strong>{" "}
              in {BRAND_CONFIG.location.label}, collects, uses, and safeguards information when you
              visit{" "}
              <span className="font-mono text-sm text-graphite">{BRAND_CONFIG.domain}</span> or
              submit a project inquiry.
            </p>
          </div>

          <div className="space-y-8 text-[15px] leading-relaxed text-slate-text">
            <section>
              <h2 className="font-sans text-xl font-semibold text-graphite mb-2.5">
                1. Information You Provide Voluntarily
              </h2>
              <p className="mb-3">
                You may explore studio stations, pricing tiers, and portfolio previews without
                creating an account or sharing personal information. When you submit an inquiry
                through our project brief form, we collect only the details needed to prepare a
                scope confirmation and respond to you:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Your name and phone or WhatsApp number for callback and quotation follow-up.</li>
                <li>Optional email address and business or institution name.</li>
                <li>
                  Selected studio stations, pricing tiers, optional add-ons, and any project notes
                  you include.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-sans text-xl font-semibold text-graphite mb-2.5">
                2. Cookies, Consent Controls &amp; PII-Free Analytics
              </h2>
              <p className="mb-3">
                When you first visit Suryajyoti Digitals, analytics storage remains disabled until
                you choose <strong>Accept Analytics</strong> in our privacy banner. Choosing{" "}
                <strong>Essential Only</strong> stores only your preference locally in your browser
                (<span className="font-mono text-xs">sj_cookie_consent_v1</span>) so we do not
                re-prompt you unnecessarily, and keeps Google Analytics cookies turned off.
              </p>
              <p>
                When analytics is enabled, we use Google Analytics 4 ({BRAND_CONFIG.ga4MeasurementId})
                with IP anonymization enabled and Google advertising signals disabled to understand
                overall studio usage. Our analytics layer enforces a strict parameter allowlist
                covering anonymous studio events only (such as station selection, tier selection,
                add-on toggles, and CTA placement). Personal identifiers—including client names,
                phone numbers, email addresses, custom inquiry messages, and raw WhatsApp URLs—are
                stripped prior to dispatch and are never sent to Google Analytics. You can update or
                withdraw your analytics choice at any time via <strong>Cookie Preferences</strong>{" "}
                in the website footer.
              </p>
            </section>

            <section>
              <h2 className="font-sans text-xl font-semibold text-graphite mb-2.5">
                3. WhatsApp Quotation Summaries &amp; Inquiry Delivery
              </h2>
              <p className="mb-3">
                When you choose the WhatsApp quotation shortcut, your browser composes a scope
                summary (selected stations, pricing tiers, indicative INR range, and estimated
                turnaround) directly on your device without transmitting personal contact fields
                until you choose to message our official studio WhatsApp number (
                {BRAND_CONFIG.phoneDisplay}).
              </p>
              <p>
                Direct form submissions sent via <span className="font-mono text-xs">/api/inquiry</span>{" "}
                and callback popup requests sent via{" "}
                <span className="font-mono text-xs">/api/followup</span> are validated, sanitized,
                stored in the protected studio lead database for owner follow-up, and forwarded
                solely to authorized {BRAND_CONFIG.legalEntity} studio personnel via encrypted email
                or webhook delivery channels. To protect the service from automated spam, temporary
                IP-based rate limiting is maintained briefly in volatile server memory and
                automatically pruned.
              </p>
            </section>

            <section>
              <h2 className="font-sans text-xl font-semibold text-graphite mb-2.5">
                4. Purpose, Sharing &amp; Retention
              </h2>
              <p>
                We do not sell, rent, or trade client contact details with third-party marketers or
                data brokers. Inquiry records are used solely to deliver requested proposals,
                websites, NFC cards, print identity deliverables, or local listing engagements, and
                to comply with applicable Indian tax and accounting obligations. We retain inquiry
                correspondence only as long as reasonably required for client communication, active
                engagements, or legal compliance.
              </p>
            </section>

            <section>
              <h2 className="font-sans text-xl font-semibold text-graphite mb-2.5">
                5. Your Rights &amp; Contact Information
              </h2>
              <p className="mb-3">
                You may request access to, correction of, or deletion of personal inquiry details
                you have shared with us at any time. Reach {BRAND_CONFIG.legalEntity} directly
                using the verified contact details below:
              </p>
              <div className="rounded-xl border border-graphite/10 bg-white/80 p-4 text-sm text-graphite space-y-1">
                <div>
                  <span className="text-slate-text">Legal Entity:</span> {BRAND_CONFIG.legalEntity}{" "}
                  (operating {BRAND_CONFIG.brandName})
                </div>
                <div>
                  <span className="text-slate-text">Proprietor:</span> {BRAND_CONFIG.ownerName}
                </div>
                <div>
                  <span className="text-slate-text">Location:</span> {BRAND_CONFIG.location.label}
                </div>
                <div>
                  <span className="text-slate-text">Email:</span>{" "}
                  <a
                    href={`mailto:${BRAND_CONFIG.email}`}
                    className="rounded-sm font-mono break-all underline decoration-graphite/30 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                  >
                    {BRAND_CONFIG.email}
                  </a>
                </div>
                <div>
                  <span className="text-slate-text">Phone / WhatsApp:</span>{" "}
                  <a
                    href={`tel:${BRAND_CONFIG.phoneE164}`}
                    className="rounded-sm font-mono underline decoration-graphite/30 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                  >
                    {BRAND_CONFIG.phoneDisplay}
                  </a>
                </div>
              </div>
            </section>
          </div>
        </article>
      </main>

      <footer className="border-t border-graphite/10 bg-white/60">
        <div className="mx-auto flex max-w-4xl flex-col gap-2 px-6 py-6 text-xs text-slate-text sm:flex-row sm:items-center sm:justify-between">
          <p>
            {BRAND_CONFIG.brandName} is operated by {BRAND_CONFIG.legalEntity} &middot;{" "}
            {BRAND_CONFIG.location.label}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <CookiePreferencesButton />
            <Link
              href="/privacy-policy"
              className="inline-flex min-h-[40px] items-center rounded-lg text-graphite font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-[40px] items-center rounded-lg hover:text-graphite transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
