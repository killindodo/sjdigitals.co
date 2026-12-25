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
      className="fixed bottom-3 inset-x-3 sm:inset-x-auto sm:left-5 sm:bottom-4 z-[45] sm:max-w-[540px] rounded-2xl border border-graphite/12 bg-pearl/95 px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-[0_14px_40px_rgba(17,19,24,0.14)] backdrop-blur-xl"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-graphite/10 bg-white">
            <Cookie className="h-4 w-4 text-solar" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs leading-snug text-slate-text">
              <span className="font-semibold text-graphite">Cookies</span>
              {parsed.choice ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-graphite/10 bg-white px-1.5 py-0.5 font-mono text-[10px] text-graphite">
                  <ShieldCheck className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                  <span>{parsed.choice === "accepted" ? "Analytics On" : "Essential"}</span>
                </span>
              ) : null}
              <span>Essential storage + optional analytics.</span>
              <span className="inline-flex items-center gap-1.5">
                <Link
                  href="/privacy-policy"
                  className="inline-flex min-h-[28px] items-center rounded-sm font-medium text-graphite underline decoration-graphite/30 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  Privacy
                </Link>
                <span aria-hidden="true">&middot;</span>
                <Link
                  href="/terms"
                  className="inline-flex min-h-[28px] items-center rounded-sm font-medium text-graphite underline decoration-graphite/30 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  Terms
                </Link>
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => saveChoice("essential")}
            className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-graphite/15 bg-white px-3 py-1.5 text-xs font-medium text-graphite transition-colors hover:bg-graphite/5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
          >
            Essential
          </button>
          <button
            type="button"
            onClick={() => saveChoice("accepted")}
            className="inline-flex min-h-[38px] items-center justify-center rounded-xl bg-graphite px-3.5 py-1.5 text-xs font-semibold text-pearl transition-colors hover:bg-graphite/90 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
          >
            Accept
          </button>
          {parsed.choice !== null ? (
            <button
              ref={closeBtnRef}
              type="button"
              onClick={dismissPreferences}
              aria-label="Close cookie preferences"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-graphite/12 bg-white text-graphite hover:bg-graphite hover:text-pearl transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
