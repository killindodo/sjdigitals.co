"use client";

import Link from "next/link";
import Image from "next/image";
import type { MouseEvent } from "react";
import {
  ArrowUpRight,
  Clock,
  Code2,
  Eye,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
} from "lucide-react";
import { BRAND_CONFIG } from "@/data/brand";
import { trackStudioEvent } from "@/lib/analytics";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";
import { openCookiePreferences } from "@/components/legal/CookieConsent";
import { openFollowUpPopup } from "@/components/contact/FollowUpPopup";
import { useStudioSite } from "@/components/studio/StudioSiteContext";

const COPYRIGHT_YEAR = 2026;

export function Footer() {
  const { scrollToTarget } = useStudioRuntime();
  const { totalViews } = useStudioSite();

  const handleJump = (event: MouseEvent<HTMLAnchorElement>, target: string) => {
    event.preventDefault();
    scrollToTarget(target);
  };

  return (
    <footer className="relative z-20 border-t border-graphite/10 bg-white/45 backdrop-blur-xl pointer-events-auto">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 py-12 md:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-3">
              <Image
                src="/media/sjlogo.webp"
                alt={`${BRAND_CONFIG.brandName} logo`}
                width={800}
                height={333}
                className="h-9 w-auto object-contain shrink-0"
              />
              <span className="font-sans text-lg font-bold tracking-tight text-graphite">
                {BRAND_CONFIG.brandName}
              </span>
            </div>

            <p className="max-w-md text-sm leading-relaxed text-slate-text">
              Digital craft, tap-to-share NFC hardware, print identity, and Google Maps growth
              engineered for ambitious businesses and institutions.
            </p>

            <div className="space-y-2 pt-1 text-xs text-slate-text">
              <p className="font-mono uppercase tracking-[0.12em] text-graphite">
                Operated by {BRAND_CONFIG.legalEntity}
              </p>
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-solar" aria-hidden="true" />
                <span>{BRAND_CONFIG.location.label}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 shrink-0 text-solar" aria-hidden="true" />
                <span>{BRAND_CONFIG.businessHours}</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-4 space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-slate-text">
              Direct Studio Desk
            </h2>
            <ul className="space-y-0.5 text-sm">
              <li>
                <a
                  href={BRAND_CONFIG.whatsappBaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackStudioEvent("whatsapp_cta_click", { cta_location: "footer" })
                  }
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg font-medium text-graphite hover:text-amber-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  <MessageCircle className="h-4 w-4 shrink-0 text-solar" aria-hidden="true" />
                  <span>WhatsApp Studio Desk</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-text" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={`tel:${BRAND_CONFIG.phoneE164}`}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg font-mono text-xs sm:text-sm text-graphite hover:text-amber-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  <Phone className="h-4 w-4 shrink-0 text-solar" aria-hidden="true" />
                  <span>{BRAND_CONFIG.phoneDisplay}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${BRAND_CONFIG.email}`}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg text-sm text-graphite hover:text-amber-700 transition-colors break-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  <Mail className="h-4 w-4 shrink-0 text-solar" aria-hidden="true" />
                  <span>{BRAND_CONFIG.email}</span>
                </a>
              </li>
              <li>
                <a
                  href={BRAND_CONFIG.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg font-mono text-xs text-slate-text hover:text-graphite transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  <Code2 className="h-4 w-4 shrink-0 text-solar" aria-hidden="true" />
                  <span>GitHub // killindodo</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-slate-text">
              Studio Navigation
            </h2>
            <ul className="space-y-0.5 text-sm text-slate-text">
              <li>
                <a
                  href="#showcase"
                  onClick={(e) => handleJump(e, "#showcase")}
                  className="inline-flex min-h-[40px] items-center rounded-lg hover:text-graphite transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  Hardware &amp; Service Showcase
                </a>
              </li>
              <li>
                <a
                  href="#studio-map"
                  onClick={(e) => handleJump(e, "#studio-map")}
                  className="inline-flex min-h-[40px] items-center rounded-lg hover:text-graphite transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  Build Your Package
                </a>
              </li>
              <li>
                <a
                  href="#selected-work"
                  onClick={(e) => handleJump(e, "#selected-work")}
                  className="inline-flex min-h-[40px] items-center rounded-lg hover:text-graphite transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  Selected Work
                </a>
              </li>
              <li className="pt-1 border-t border-graphite/10">
                <Link
                  href="/privacy-policy"
                  className="inline-flex min-h-[40px] items-center rounded-lg hover:text-graphite transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="inline-flex min-h-[40px] items-center rounded-lg hover:text-graphite transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-graphite/10 pt-6 text-xs text-slate-text sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <p>
              &copy; {COPYRIGHT_YEAR} {BRAND_CONFIG.brandName}. Operated by{" "}
              {BRAND_CONFIG.legalEntity}.
            </p>
            {typeof totalViews === "number" ? (
              <span
                aria-label={`${totalViews.toLocaleString("en-IN")} website views`}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/65 bg-white/55 px-3 py-1 font-mono tabular-nums text-[11px] font-semibold text-graphite shadow-2xs backdrop-blur-md"
              >
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-600"
                  aria-hidden="true"
                />
                <Eye className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                <span>{totalViews.toLocaleString("en-IN")} Views</span>
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={openFollowUpPopup}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-1 font-medium text-graphite hover:text-amber-700 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              <PhoneCall className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
              <span>Request Callback</span>
            </button>
            <button
              type="button"
              onClick={openCookiePreferences}
              className="inline-flex min-h-[40px] items-center rounded-lg px-1 hover:text-graphite transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              Cookie Preferences
            </button>
            <Link
              href="/privacy-policy"
              className="inline-flex min-h-[40px] items-center rounded-lg px-1 hover:text-graphite transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-[40px] items-center rounded-lg px-1 hover:text-graphite transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              Terms of Service
            </Link>
            <Link
              href="/admin"
              prefetch={false}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-1 hover:text-graphite transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              <Lock className="h-3 w-3 text-slate-text" aria-hidden="true" />
              <span>Owner Admin</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
