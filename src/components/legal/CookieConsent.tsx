"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { Cookie, ShieldCheck, X } from "lucide-react";

const CONSENT_STORAGE_KEY = "sj_cookie_consent_v1";

export type CookieConsentChoice = "accepted" | "essential";

interface ConsentStoreState {
  choice: CookieConsentChoice | null;
  forceOpen: boolean;
}

const listeners = new Set<() => void>();
let forceOpenModal = false;
let cachedRawChoice: string | null | undefined;
let cachedSnapshot = "";

function readStoredChoice(): CookieConsentChoice | null {
  if (typeof window === "undefined") return null;
  try {
    const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return val === "accepted" || val === "essential" ? val : null;
  } catch {
    return null;
  }
}

function applyGtagConsent(choice: CookieConsentChoice) {
  if (typeof window === "undefined") return;
  const gtagFn = (window as Window & { gtag?: (...args: unknown[]) => void })
    .gtag;
  if (typeof gtagFn !== "function") return;
  gtagFn("consent", "update", {
    analytics_storage: choice === "accepted" ? "granted" : "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
}

function emitConsentChange() {
  cachedRawChoice = undefined;
  listeners.forEach((listener) => listener());
}

export function openCookiePreferences() {
  forceOpenModal = true;
  emitConsentChange();
}

export function CookiePreferencesButton({
  className = "inline-flex min-h-[40px] items-center rounded-lg hover:text-graphite transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite",
}: {
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={openCookiePreferences}
      className={className}
    >
      Cookie Preferences
    </button>
  );
}

function subscribeConsentStore(callback: () => void) {
  listeners.add(callback);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === CONSENT_STORAGE_KEY || event.key === null) {
      emitConsentChange();
    }
  };
  const handleCustomOpen = () => {
    openCookiePreferences();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener("sj-open-cookie-preferences", handleCustomOpen);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener("sj-open-cookie-preferences", handleCustomOpen);
  };
}

function getConsentSnapshot(): string {
  const choice = readStoredChoice();
  const nextRaw = `${choice ?? "unset"}:${forceOpenModal ? "1" : "0"}`;
  if (cachedRawChoice !== nextRaw) {
    cachedRawChoice = nextRaw;
    cachedSnapshot = nextRaw;
  }
  return cachedSnapshot;
}

function getServerConsentSnapshot(): string {
  return "server:0";
}

function parseSnapshot(raw: string): ConsentStoreState | null {
  if (raw === "server:0") return null;
  const [choicePart, forcePart] = raw.split(":");
  return {
    choice:
      choicePart === "accepted" || choicePart === "essential"
        ? choicePart
        : null,
    forceOpen: forcePart === "1",
  };
}

export function CookieConsent() {
  const rawSnapshot = useSyncExternalStore(
    subscribeConsentStore,
    getConsentSnapshot,
    getServerConsentSnapshot,
  );
  const parsed = parseSnapshot(rawSnapshot);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevActiveRef = useRef<HTMLElement | null>(null);
  const isForceOpen = Boolean(parsed?.forceOpen);

  // Sync saved analytics consent with gtag on initial mount when already accepted
  useEffect(() => {
    const stored = readStoredChoice();
    if (stored) {
      applyGtagConsent(stored);
    }
  }, []);

  // Support Escape dismissal and focus return when manually reopened
  useEffect(() => {
    if (!isForceOpen) return;
    prevActiveRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const timer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 20);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        forceOpenModal = false;
        emitConsentChange();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      if (prevActiveRef.current && document.contains(prevActiveRef.current)) {
        prevActiveRef.current.focus();
      }
      prevActiveRef.current = null;
    };
  }, [isForceOpen]);

  if (!parsed) return null;

  const isVisible = parsed.choice === null || parsed.forceOpen;
  if (!isVisible) return null;

  const saveChoice = (choice: CookieConsentChoice) => {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
    } catch {
      // Ignore storage quota / private mode restrictions gracefully
    }
    forceOpenModal = false;
    applyGtagConsent(choice);
    emitConsentChange();
  };

  const dismissPreferences = () => {
    forceOpenModal = false;
    emitConsentChange();
  };

  return (
    <aside
      role="dialog"
      aria-label="Cookie and analytics preferences"
      className="fixed bottom-4 left-4 right-4 sm:right-auto sm:left-5 z-[95] sm:w-full sm:max-w-[400px] rounded-2xl border border-graphite/15 bg-pearl/95 p-4 sm:p-5 shadow-[0_24px_60px_rgba(24,25,27,0.18)] backdrop-blur-xl prismatic-border"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-graphite/12 bg-white shadow-2xs">
            <Cookie className="h-4.5 w-4.5 text-solar" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-text">
                Privacy &amp; Cookies
              </span>
              {parsed.choice ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-graphite/12 bg-white px-2 py-0.5 font-mono text-[10px] text-graphite">
                  <ShieldCheck className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                  <span>
                    Current: {parsed.choice === "accepted" ? "Analytics Enabled" : "Essential Only"}
                  </span>
                </span>
              ) : null}
            </div>
            <h2 className="mt-1 font-sans text-sm sm:text-base font-semibold text-graphite">
              Your Privacy Choices at Suryajyoti Digitals
            </h2>
            <p className="mt-1 text-xs sm:text-sm leading-relaxed text-slate-text">
              We use essential browser storage to remember your preference, plus optional
              analytics cookies to understand popular services (never personal names,
              phone numbers, or advertising tracking).{" "}
              <Link
                href="/privacy-policy"
                className="rounded-sm font-medium text-graphite underline decoration-graphite/30 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
              >
                Privacy Policy
              </Link>{" "}
              &middot;{" "}
              <Link
                href="/terms"
                className="rounded-sm font-medium text-graphite underline decoration-graphite/30 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
              >
                Terms of Service
              </Link>
              .
            </p>
          </div>
        </div>

        {parsed.choice !== null ? (
          <button
            ref={closeBtnRef}
            type="button"
            onClick={dismissPreferences}
            aria-label="Close cookie preferences"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-graphite/12 bg-white text-graphite hover:bg-graphite hover:text-pearl transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="mt-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-end gap-2">
        <button
          type="button"
          onClick={() => saveChoice("essential")}
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-graphite/15 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-graphite transition-colors hover:bg-graphite/5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
        >
          Essential Only
        </button>
        <button
          type="button"
          onClick={() => saveChoice("accepted")}
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-graphite px-5 py-2 text-xs sm:text-sm font-semibold text-pearl shadow-xs transition-colors hover:bg-graphite/90 prismatic-border-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
        >
          Accept Analytics
        </button>
      </div>
    </aside>
  );
}
