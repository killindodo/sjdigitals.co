"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Loader2,
  MessageCircle,
  PhoneCall,
  Sparkles,
  X,
} from "lucide-react";
import { buildWhatsAppInquiryUrl } from "@/lib/quotation";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";
import { useStudioSite } from "@/components/studio/StudioSiteContext";

const DISMISSED_KEY = "sj_followup_dismissed_v1";

const INTEREST_OPTIONS = [
  "Website + Google Maps Pack",
  "NFC Smart Visiting Card",
  "Logo, Brand Kit & Video Cards",
  "Restaurant QR Menu Setup",
  "Royal Wedding Video Invite",
] as const;

export function openFollowUpPopup() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("sj-open-followup-popup"));
  }
}

export function FollowUpPopup() {
  const { config } = useStudioSite();
  const { reducedMotion, openedServiceInfo, setScrollLocked } = useStudioRuntime();

  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [interest, setInterest] = useState<string>(INTEREST_OPTIONS[0]);
  const [honeypot, setHoneypot] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [invalidField, setInvalidField] = useState<"name" | "phone" | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const dialogRef = useRef<HTMLElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const previousActiveRef = useRef<HTMLElement | null>(null);
  const openedServiceInfoRef = useRef(openedServiceInfo);
  useEffect(() => {
    openedServiceInfoRef.current = openedServiceInfo;
  }, [openedServiceInfo]);
  const titleId = useId();
  const nameFieldId = useId();
  const phoneFieldId = useId();
  const errorId = useId();

  // Auto-open only after deep reading/engagement if enabled, never ambushing mobile Hero or active dialogs
  useEffect(() => {
    if (!config.followupPopup.enabled || typeof window === "undefined") {
      return;
    }

    try {
      if (window.sessionStorage.getItem(DISMISSED_KEY) === "1") {
        return;
      }
    } catch {
      // Ignore storage access errors
    }

    // Require desktop viewport and substantial scroll depth so mobile visitors are never ambushed
    if (window.innerWidth < 768) {
      return;
    }

    const delayMs = Math.max(25, config.followupPopup.delaySeconds) * 1000;
    let timerId: number | null = null;
    let started = false;

    const startCountdown = () => {
      if (started) return;
      started = true;
      timerId = window.setTimeout(() => {
        const anotherDialogOpen = Boolean(
          document.querySelector('[role="dialog"][aria-modal="true"]'),
        );
        if (!openedServiceInfoRef.current && !anotherDialogOpen) {
          setIsOpen(true);
        }
      }, delayMs);
    };

    const onScroll = () => {
      const progress =
        window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (progress > 0.65) {
        startCountdown();
        window.removeEventListener("scroll", onScroll);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [config.followupPopup.delaySeconds, config.followupPopup.enabled]);

  // Support explicit manual trigger button ("Request Callback")
  useEffect(() => {
    const handleManualOpen = () => {
      setErrorMsg(null);
      setSubmittedId(null);
      setIsOpen(true);
    };
    window.addEventListener("sj-open-followup-popup", handleManualOpen);
    return () => {
      window.removeEventListener("sj-open-followup-popup", handleManualOpen);
    };
  }, []);

  const handleDismiss = useCallback(() => {
    setIsOpen(false);
    try {
      window.sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // Ignore storage restriction
    }
  }, []);

  const handleExitComplete = useCallback(() => {
    setErrorMsg(null);
    setInvalidField(null);
    setSubmittedId(null);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    previousActiveRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setScrollLocked(true);

    const focusTimer = window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 30);

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleDismiss();
        return;
      }
      if (event.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKey);
      setScrollLocked(false);
      if (previousActiveRef.current && document.contains(previousActiveRef.current)) {
        previousActiveRef.current.focus();
      }
      previousActiveRef.current = null;
    };
  }, [handleDismiss, isOpen, setScrollLocked]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    setInvalidField(null);

    if (name.trim().length < 2) {
      setInvalidField("name");
      setErrorMsg("Please enter your name (at least 2 letters).");
      return;
    }
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      setInvalidField("phone");
      setErrorMsg("Please enter a valid 10-digit mobile or WhatsApp number.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/followup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          interest,
          source: "followup_popup",
          website: honeypot,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        id?: string;
        error?: string;
      } | null;

      if (!response.ok || !data?.ok) {
        setErrorMsg(
          data?.error ?? "Unable to save right now. Please try WhatsApp directly.",
        );
        return;
      }

      setSubmittedId(data.id ?? "SAVED");
      try {
        window.sessionStorage.setItem(DISMISSED_KEY, "1");
      } catch {
        // ignore
      }
    } catch {
      setErrorMsg("Unable to reach the server. Please retry or tap WhatsApp below.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const trimmedPhone = phone.trim();
  const whatsappHref = buildWhatsAppInquiryUrl(
    { stationIds: [] },
    {
      note: `Callback request from ${name.trim() || "website visitor"}${
        trimmedPhone ? ` (${trimmedPhone})` : ""
      }: ${interest}`,
    },
  );

  return (
    <AnimatePresence onExitComplete={handleExitComplete}>
      {isOpen ? (
        <motion.div
          key="followup-callback-backdrop"
          data-lenis-prevent="true"
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.22 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleDismiss();
          }}
          className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-[#090B10]/50 backdrop-blur-md p-3 sm:p-5 pointer-events-auto"
        >
          <motion.section
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={reducedMotion ? false : { opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: reducedMotion ? 0 : 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="glass-frosted-dark relative w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-3xl p-5 sm:p-6 text-white shadow-[0_32px_90px_rgba(0,0,0,0.48)]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 left-1/2 h-32 w-[80%] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.28)_0%,rgba(56,189,248,0.18)_60%,transparent_100%)] blur-2xl"
            />

            <div className="relative z-10 flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-300">
                  <Sparkles className="h-3 w-3 text-amber-300" aria-hidden="true" />
                  <span>Quick Sample &amp; Callback</span>
                </span>
                <h2
                  id={titleId}
                  className="mt-2 font-display text-lg sm:text-xl font-semibold leading-snug text-white"
                >
                  {config.followupPopup.headline}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-200/90 leading-relaxed">
                  {config.followupPopup.subheadline}
                </p>
              </div>

              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss callback popup"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white hover:text-graphite cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {submittedId ? (
              <div className="relative z-10 mt-5 rounded-2xl border border-emerald-400/30 bg-emerald-500/15 p-4 text-center">
                <CheckCircle2
                  className="mx-auto h-9 w-9 text-emerald-400"
                  aria-hidden="true"
                />
                <p className="mt-2 text-base font-semibold text-white">
                  Thanks, {name}!
                </p>
                <p className="mt-1 text-xs text-slate-200">
                  Reference <span className="font-mono text-amber-300">{submittedId}</span> saved. Our Gaya studio team will reach out shortly.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="soft-pill-btn inline-flex min-h-[48px] items-center justify-center gap-2 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <MessageCircle className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    <span>Message on WhatsApp Now</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="soft-pill-btn inline-flex min-h-[44px] items-center justify-center border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    Back to Website
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="relative z-10 mt-4 space-y-3" noValidate>
                {/* Invisible anti-bot honeypot */}
                <input
                  type="text"
                  name="website"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="sr-only"
                />

                <div>
                  <label
                    htmlFor={nameFieldId}
                    className="block font-mono text-[10px] uppercase tracking-[0.14em] text-slate-200 mb-1"
                  >
                    Your Name *
                  </label>
                  <input
                    ref={nameInputRef}
                    id={nameFieldId}
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (invalidField === "name") setInvalidField(null);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    aria-invalid={invalidField === "name"}
                    aria-describedby={invalidField === "name" && errorMsg ? errorId : undefined}
                    placeholder="e.g. Rahul Sharma / Galaxy Cafe"
                    className="w-full rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-300/75 focus:border-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                  />
                </div>

                <div>
                  <label
                    htmlFor={phoneFieldId}
                    className="block font-mono text-[10px] uppercase tracking-[0.14em] text-slate-200 mb-1"
                  >
                    Phone / WhatsApp Number *
                  </label>
                  <input
                    id={phoneFieldId}
                    type="tel"
                    inputMode="tel"
                    required
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (invalidField === "phone") setInvalidField(null);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    aria-invalid={invalidField === "phone"}
                    aria-describedby={invalidField === "phone" && errorMsg ? errorId : undefined}
                    placeholder="e.g. 98765 43210"
                    className="w-full rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 font-mono text-sm text-white placeholder:text-slate-300/75 focus:border-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                  />
                </div>

                <div>
                  <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-slate-200 mb-1.5">
                    Interested In
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {INTEREST_OPTIONS.map((opt) => {
                      const active = interest === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setInterest(opt)}
                          className={`min-h-[36px] rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                            active
                              ? "border-amber-300 bg-white text-graphite font-semibold"
                              : "border-white/20 bg-white/8 text-slate-100 hover:bg-white/15"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {errorMsg ? (
                  <p id={errorId} role="alert" className="text-xs text-rose-300">
                    {errorMsg}
                  </p>
                ) : null}

                <div className="pt-1 flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="soft-pill-btn prismatic-border-hover flex-1 inline-flex min-h-[48px] items-center justify-center gap-2 bg-white px-5 py-2.5 text-sm font-semibold text-graphite shadow-md hover:bg-pearl disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <PhoneCall className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    )}
                    <span>{isSubmitting ? "Sending..." : "Send Samples & Call Me"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="soft-pill-btn inline-flex min-h-[48px] items-center justify-center border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-medium text-white hover:bg-white/20 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    Later
                  </button>
                </div>
              </form>
            )}
          </motion.section>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
