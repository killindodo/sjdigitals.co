import type { Metadata } from "next";
import Link from "next/link";
import { BRAND_CONFIG } from "@/data/brand";
import { CookiePreferencesButton } from "@/components/legal/CookieConsent";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: `Terms of Service for ${BRAND_CONFIG.brandName}, operated by ${BRAND_CONFIG.legalEntity} in ${BRAND_CONFIG.location.label}. Covers scope, estimates, turnarounds, and deliverables.`,
  alternates: {
    canonical: "/terms",
  },
};

const LAST_UPDATED_LABEL = "December 2, 2026";

export default function TermsOfServicePage() {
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
              href="/privacy-policy"
              className="inline-flex min-h-[40px] items-center rounded-lg text-slate-text hover:text-graphite transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              Privacy Policy
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-12 md:py-16">
        <article className="glass-surface rounded-2xl p-7 md:p-12 shadow-sm">
          <div className="mb-8 border-b border-graphite/10 pb-8">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-slate-text mb-3">
              Service Agreement // Effective {LAST_UPDATED_LABEL}
            </p>
            <h1 className="font-sans text-3xl md:text-4xl font-semibold tracking-tight text-graphite mb-4">
              Terms of Service
            </h1>
            <p className="text-base leading-relaxed text-slate-text">
              These Terms of Service govern your use of{" "}
              <span className="font-mono text-sm text-graphite">{BRAND_CONFIG.domain}</span> and
              digital, print, NFC, or local marketing engagements commissioned from{" "}
              <strong className="font-medium text-graphite">{BRAND_CONFIG.brandName}</strong>,
              operated by{" "}
              <strong className="font-medium text-graphite">{BRAND_CONFIG.legalEntity}</strong>,{" "}
              {BRAND_CONFIG.location.label}.
            </p>
          </div>

          <div className="space-y-8 text-[15px] leading-relaxed text-slate-text">
            <section>
              <h2 className="font-sans text-xl font-semibold text-graphite mb-2.5">
                1. Indicative Quotations &amp; Scope Confirmation
              </h2>
              <p>
                Interactive INR ranges, combo adjustments, and turnaround timelines shown in the
                studio configurator are indicative estimates designed to help you plan your launch.
                Final project pricing, milestones, recurring maintenance terms (such as monthly or
                annual Google Business Profile plans), and delivery dates take effect only upon
                written confirmation between you and {BRAND_CONFIG.legalEntity} after reviewing
                your exact requirements.
              </p>
            </section>

            <section>
              <h2 className="font-sans text-xl font-semibold text-graphite mb-2.5">
                2. Client Inputs, Turnarounds &amp; Revisions
              </h2>
              <p className="mb-3">
                Published turnarounds (such as 24-48 hours for digital invitations or 3-7 days for
                web portals and local listings) commence once required business information, text
                copy, logos, menu items, or verification access are provided by the client.
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  You warrant that all brand names, photos, menus, and media provided for websites,
                  listings, or print layouts are owned by you or properly licensed.
                </li>
                <li>
                  Reasonable revision rounds within the agreed scope are included prior to final
                  deployment or CMYK 300 DPI print export. Material scope expansions are quoted
                  separately.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-sans text-xl font-semibold text-graphite mb-2.5">
                3. Third-Party Platforms, Domains &amp; NFC Hardware
              </h2>
              <p>
                Certain services interact with external platforms including domain registrars,
                hosting providers, Google Business Profile, JustDial, IndiaMART, Sulekha,
                TradeIndia, Bing Places, and WhatsApp Business. Platform verification outcomes,
                listing moderation timelines, and third-party registrar or hosting renewal fees are
                governed by those respective providers&apos; policies. Physical NFC smart cards
                require NFC-enabled Android or iPhone hardware for tap-to-share use, alongside a
                printed QR fallback for older devices.
              </p>
            </section>

            <section>
              <h2 className="font-sans text-xl font-semibold text-graphite mb-2.5">
                4. Payments &amp; Intellectual Property
              </h2>
              <p>
                Project work typically proceeds against agreed advance and completion milestones
                quoted in Indian Rupees (INR). Upon full payment of all agreed invoices, finalized
                custom deliverables (website source/deployments, vector brand files, print masters,
                and digital creatives created specifically for your order) are assigned for your
                commercial use, excluding underlying open-source packages and studio tooling.
              </p>
            </section>

            <section>
              <h2 className="font-sans text-xl font-semibold text-graphite mb-2.5">
                5. Privacy, Cookies &amp; Governing Law
              </h2>
              <p className="mb-3">
                Use of this site is also governed by our{" "}
                <Link
                  href="/privacy-policy"
                  className="rounded-sm font-medium text-graphite underline decoration-graphite/30 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  Privacy Policy
                </Link>{" "}
                and our Cookie Preferences banner, which lets you choose Essential Only storage or
                optional anonymous analytics at any time.
              </p>
              <p className="mb-3">
                To the fullest extent permitted by applicable law, {BRAND_CONFIG.legalEntity} shall
                not be liable for indirect, incidental, or consequential losses arising from
                third-party hosting outages, search engine algorithm changes, or delayed client
                approvals. Aggregate liability for any commissioned project shall not exceed the
                total fee actually paid for that specific project phase.
              </p>
              <p>
                These Terms are governed by the laws of India, with exclusive jurisdiction in the
                competent courts of Gaya, Bihar, India.
              </p>
            </section>

            <section>
              <h2 className="font-sans text-xl font-semibold text-graphite mb-2.5">
                6. Studio Contact
              </h2>
              <div className="rounded-xl border border-graphite/10 bg-white/80 p-4 text-sm text-graphite space-y-1">
                <div>
                  <span className="text-slate-text">Operator:</span> {BRAND_CONFIG.legalEntity}{" "}
                  ({BRAND_CONFIG.brandName})
                </div>
                <div>
                  <span className="text-slate-text">Support Hours:</span>{" "}
                  {BRAND_CONFIG.businessHours}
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
              className="inline-flex min-h-[40px] items-center rounded-lg hover:text-graphite transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-[40px] items-center rounded-lg text-graphite font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
