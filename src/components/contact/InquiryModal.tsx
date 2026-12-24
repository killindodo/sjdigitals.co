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
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Loader2,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { ProductFamilyId } from "@/data/services";
import type { QuotationResult } from "@/lib/quotation";
import { parseInquiryPayload } from "@/lib/validation";
import { trackStudioEvent } from "@/lib/analytics";
import { useStudioRuntime } from "@/components/motion/StudioRuntimeProvider";
import { resolveAnonymousQuoteBand } from "@/components/configurator/EstimateDock";

export interface InquiryModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly selectedStationIds: readonly ProductFamilyId[];
  readonly selectedTierByFamily: Partial<Record<ProductFamilyId, string>>;
  readonly selectedAddonIds: readonly string[];
  readonly quotation: QuotationResult;
  readonly whatsappUrl: string;
}

interface InquiryApiResponse {
  readonly ok?: boolean;
  readonly id?: string;
  readonly mode?: string;
  readonly error?: string;
  readonly retryAfterSeconds?: number;
  readonly fieldErrors?: Record<string, string[]>;
  readonly quotation?: QuotationResult;
}

interface ConfirmedSubmission {
  readonly id: string;
  readonly quotation: QuotationResult;
}

function formatRetryGuidance(seconds: number | null): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) {
    return "Please wait a few minutes before submitting again, or use the direct WhatsApp option below.";
  }
  if (seconds < 90) {
    return `Too many requests from this network. Please wait ${Math.ceil(seconds)} seconds before retrying, or send your estimate directly on WhatsApp.`;
  }
  const minutes = Math.ceil(seconds / 60);
  return `Too many requests from this network. Please wait about ${minutes} minute${minutes === 1 ? "" : "s"} before retrying, or send your estimate directly on WhatsApp.`;
}

export function InquiryModal({
  isOpen,
  onClose,
  selectedStationIds,
  selectedTierByFamily,
  selectedAddonIds,
  quotation,
  whatsappUrl,
}: InquiryModalProps) {
  const { setScrollLocked, reducedMotion } = useStudioRuntime();

  const titleId = useId();
  const descriptionId = useId();
  const nameFieldId = useId();
  const phoneFieldId = useId();
  const emailFieldId = useId();
  const businessFieldId = useId();
  const messageFieldId = useId();
  const honeypotFieldId = useId();

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousActiveRef = useRef<HTMLElement | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [message, setMessage] = useState("");
  const [honeypotWebsite, setHoneypotWebsite] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [confirmation, setConfirmation] = useState<ConfirmedSubmission | null>(null);

  const handleClose = useCallback(() => {
    setScrollLocked(false);
    onClose();
  }, [onClose, setScrollLocked]);

  // Lenis + document overflow scroll-lock synchronized strictly with modal lifecycle
  useEffect(() => {
    if (!isOpen) {
      setScrollLocked(false);
      return;
    }

    setScrollLocked(true);
    return () => {
      setScrollLocked(false);
    };
  }, [isOpen, setScrollLocked]);

  // Capture/restore focus strictly on modal open/close boundaries
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    previousActiveRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusTimer = window.requestAnimationFrame(() => {
      if (nameInputRef.current) {
        nameInputRef.current.focus();
      } else {
        closeButtonRef.current?.focus();
      }
    });

    return () => {
      window.cancelAnimationFrame(focusTimer);
      if (previousActiveRef.current && document.contains(previousActiveRef.current)) {
        previousActiveRef.current.focus();
      }
      previousActiveRef.current = null;
    };
  }, [isOpen]);

  // Shift focus cleanly to close button once submission confirmation view mounts
  useEffect(() => {
    if (!isOpen || !confirmation) {
      return;
    }
    const timer = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(timer);
  }, [isOpen, confirmation]);

  // Escape key & dialog Tab focus trap while open
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) {
        return;
      }

      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);

      if (focusables.length === 0) {
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, handleClose]);

  const handleExitComplete = useCallback(() => {
    setFormError(null);
    setFieldErrors({});
    setIsRateLimited(false);
    setConfirmation(null);
  }, []);

  const handleWhatsAppFallback = useCallback(
    (ctaLocation: string) => {
      const targetQuotation = confirmation?.quotation ?? quotation;
      trackStudioEvent("whatsapp_cta_click", {
        cta_location: ctaLocation,
        station_count: selectedStationIds.length,
        quote_band: resolveAnonymousQuoteBand(targetQuotation),
      });
    },
    [confirmation, quotation, selectedStationIds.length]
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setFormError(null);
    setFieldErrors({});
    setIsRateLimited(false);

    const activeTierSelections: Partial<Record<ProductFamilyId, string>> = {};
    for (const stationId of selectedStationIds) {
      const tierId = selectedTierByFamily[stationId];
      if (tierId) {
        activeTierSelections[stationId] = tierId;
      }
    }

    const payload = {
      name,
      phone,
      email,
      businessName,
      selectedStationIds: [...selectedStationIds],
      selectedTierIds: activeTierSelections,
      selectedAddonIds: [...selectedAddonIds],
      estimatedMinInr: quotation.minTotalInr,
      estimatedMaxInr: quotation.maxTotalInr,
      message,
      website: honeypotWebsite,
    };

    const clientCheck = parseInquiryPayload(payload);
    if (!clientCheck.ok) {
      setFieldErrors(clientCheck.fieldErrors);
      setFormError(clientCheck.error);
      return;
    }

    const quoteBand = resolveAnonymousQuoteBand(quotation);
    trackStudioEvent("inquiry_form_submit", {
      station_count: selectedStationIds.length,
      quote_band: quoteBand,
      cta_location: "inquiry_modal",
    });

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/inquiry", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => null)) as InquiryApiResponse | null;

      if (response.status === 429) {
        const retryHeader = response.headers.get("Retry-After");
        const parsedHeaderSeconds = retryHeader ? Number(retryHeader) : NaN;
        const retrySeconds =
          typeof data?.retryAfterSeconds === "number"
            ? data.retryAfterSeconds
            : Number.isFinite(parsedHeaderSeconds)
              ? parsedHeaderSeconds
              : null;

        setIsRateLimited(true);
        setFormError(formatRetryGuidance(retrySeconds));
        return;
      }

      if (response.status === 400) {
        if (data?.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        setFormError(data?.error ?? "Please check the highlighted form fields.");
        return;
      }

      if (!response.ok || !data?.ok) {
        setFormError(
          data?.error ??
            "Unable to deliver your inquiry right now. Please connect with us directly on WhatsApp."
        );
        return;
      }

      const authoritativeQuotation = data.quotation ?? quotation;
      trackStudioEvent("inquiry_form_success", {
        station_count: selectedStationIds.length,
        quote_band: resolveAnonymousQuoteBand(authoritativeQuotation),
        cta_location: "inquiry_modal",
      });

      setConfirmation({
        id: data.id ?? "SJD-CONFIRMED",
        quotation: authoritativeQuotation,
      });
    } catch {
      setFormError(
        "Network interruption prevented sending your inquiry. Please retry or send your scope directly on WhatsApp."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const backdropTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const };

  const panelTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.24, ease: [0.16, 1, 0.3, 1] as const };

  return (
    <AnimatePresence onExitComplete={handleExitComplete}>
      {isOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          data-lenis-prevent="true"
        >
          {/* Backdrop */}
          <motion.div
            key="inquiry-modal-backdrop"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={backdropTransition}
            onClick={handleClose}
            aria-hidden="true"
            className="fixed inset-0 bg-graphite/55 backdrop-blur-sm"
          />

          {/* Modal Dialog Panel */}
          <motion.div
            key="inquiry-modal-panel"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
            transition={panelTransition}
            className="relative z-10 max-h-[90dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-2xl border border-graphite/15 bg-pearl p-5 sm:p-7 shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-graphite/[0.08] pb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-amber-800">
                  <ShieldCheck className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                  <span>Suryajyoti Digitals // Project Inquiry</span>
                </span>
                <h2
                  id={titleId}
                  className="mt-1 font-sans text-2xl font-semibold tracking-tight text-graphite"
                >
                  {confirmation
                    ? "Inquiry Received & Scope Logged"
                    : "Confirm Scope & Request Studio Callback"}
                </h2>
                <p id={descriptionId} className="mt-1 text-sm text-slate-text">
                  {confirmation
                    ? "Your selected scope and authoritative INR estimate have been logged with our team."
                    : "Review your selected blueprint stations below and share your contact details."}
                </p>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={handleClose}
                aria-label="Close inquiry modal"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-graphite/12 bg-white text-graphite transition-colors hover:bg-graphite hover:text-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {confirmation ? (
              /* Confirmation State */
              <div className="mt-5 space-y-5">
                <div className="rounded-2xl border border-emerald-700/20 bg-emerald-50/80 p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="font-mono text-xs uppercase tracking-[0.14em] text-emerald-800">
                        Reference ID: {confirmation.id}
                      </p>
                      <p className="mt-1 text-sm font-medium text-graphite">
                        Thank you. Our studio team will review your project specifications and respond
                        during business hours (09:00 AM - 09:00 PM IST).
                      </p>
                    </div>
                  </div>
                </div>

                {/* Server-recomputed Quotation Summary */}
                <div className="rounded-2xl border border-graphite/12 bg-white p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-graphite/[0.08] pb-3">
                    <span className="font-mono text-xs uppercase tracking-[0.14em] text-slate-text">
                      Verified Scope Summary
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-text">
                      <Clock className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                      <span>{confirmation.quotation.estimatedTurnaround}</span>
                    </span>
                  </div>

                  {confirmation.quotation.lineItems.length > 0 ? (
                    <ul className="my-3 space-y-2">
                      {confirmation.quotation.lineItems.map((item) => (
                        <li
                          key={`confirm-item-${item.id}`}
                          className="flex items-center justify-between gap-3 text-sm"
                        >
                          <div className="min-w-0">
                            <span className="font-medium text-graphite">{item.title}</span>
                            <span className="block text-xs text-slate-text">
                              {item.stationCode ? `${item.stationCode} // ` : "Add-on // "}
                              {item.tierLabel}
                            </span>
                          </div>
                          <span className="shrink-0 font-mono tabular-nums text-xs font-semibold text-graphite">
                            {item.priceRangeLabel}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="my-3 text-sm text-slate-text">
                      Custom Studio Consultation (No fixed station pre-selected)
                    </p>
                  )}

                  <div className="flex items-center justify-between border-t border-graphite/[0.08] pt-3">
                    <span className="text-sm font-medium text-slate-text">
                      Server-Verified Indicative Range
                    </span>
                    <span className="font-mono tabular-nums text-lg font-semibold text-graphite">
                      {confirmation.quotation.formattedTotalRange}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-1">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleWhatsAppFallback("inquiry_confirmation")}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-graphite/15 bg-white px-4 py-2.5 text-sm font-medium text-graphite shadow-2xs transition-colors hover:bg-pearl prismatic-border-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                  >
                    <MessageCircle className="h-4 w-4 text-solar" aria-hidden="true" />
                    <span>Continue on WhatsApp</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-text" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={handleClose}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-graphite px-5 py-2.5 text-sm font-medium text-pearl shadow-sm transition-colors hover:bg-graphite/90 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              /* Scope Summary + Inquiry Form */
              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
                {/* Selected Quotation Breakdown Card */}
                <div className="rounded-2xl border border-graphite/12 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-graphite/[0.08] pb-2.5">
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-text">
                      Configured Estimate ({selectedStationIds.length}{" "}
                      {selectedStationIds.length === 1 ? "Station" : "Stations"})
                    </span>
                    <span className="font-mono tabular-nums text-xs font-semibold text-graphite">
                      {quotation.formattedTotalRange}
                    </span>
                  </div>

                  {quotation.lineItems.length > 0 ? (
                    <ul className="mt-2.5 space-y-1.5">
                      {quotation.lineItems.map((item) => (
                        <li
                          key={`modal-item-${item.id}`}
                          className="flex items-center justify-between gap-3 text-xs sm:text-sm"
                        >
                          <span className="min-w-0 truncate text-graphite">
                            <span className="font-mono text-[11px] text-amber-800 mr-1.5">
                              {item.stationCode ?? "ADD-ON"}
                            </span>
                            <span className="font-medium">{item.title}</span>
                            <span className="text-slate-text"> — {item.tierLabel}</span>
                          </span>
                          <span className="shrink-0 font-mono tabular-nums text-xs font-semibold text-graphite">
                            {item.priceRangeLabel}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2.5 text-xs sm:text-sm text-slate-text">
                      General Studio Consultation — tell us what you need in your brief below.
                    </p>
                  )}

                  {quotation.comboDiscountApplied && quotation.indicativeComboRangeInr ? (
                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-solar/25 bg-solar/10 px-3 py-2 text-xs text-graphite">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-800" aria-hidden="true" />
                      <span>
                        Eligible for {quotation.comboRule?.label}: indicative combo range{" "}
                        <strong className="font-mono tabular-nums">
                          {quotation.indicativeComboRangeInr.formattedRange}
                        </strong>
                        .
                      </span>
                    </div>
                  ) : null}
                </div>

                {/* Form Error / Rate Limit Banner */}
                {formError ? (
                  <div
                    role="alert"
                    className={`rounded-xl border p-3.5 text-sm ${
                      isRateLimited
                        ? "border-amber-700/30 bg-amber-50 text-amber-950"
                        : "border-red-700/25 bg-red-50 text-red-900"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <div className="space-y-2">
                        <p>{formError}</p>
                        {isRateLimited ? (
                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => handleWhatsAppFallback("inquiry_rate_limit_fallback")}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-graphite/15 bg-white px-3 py-2 text-xs font-semibold text-graphite hover:bg-pearl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                          >
                            <MessageCircle className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                            <span>Send Directly on WhatsApp Instead</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ) : null}

                {/* Hidden Anti-Bot Honeypot Field */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor={honeypotFieldId}>Website</label>
                  <input
                    id={honeypotFieldId}
                    name="website"
                    type="text"
                    value={honeypotWebsite}
                    onChange={(e) => setHoneypotWebsite(e.target.value)}
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </div>

                {/* Contact Inputs */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={nameFieldId}
                      className="block text-xs font-semibold uppercase tracking-[0.08em] text-graphite"
                    >
                      Your Name <span className="text-amber-800">*</span>
                    </label>
                    <input
                      ref={nameInputRef}
                      id={nameFieldId}
                      name="name"
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (fieldErrors.name) {
                          setFieldErrors((prev) => {
                            const next = { ...prev };
                            delete next.name;
                            return next;
                          });
                        }
                      }}
                      placeholder="e.g. Aarav Sharma"
                      aria-invalid={Boolean(fieldErrors.name)}
                      aria-describedby={fieldErrors.name ? `${nameFieldId}-error` : undefined}
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-graphite/15 bg-white px-3.5 py-2.5 text-sm text-graphite placeholder:text-slate-text/75 focus:border-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                    />
                    {fieldErrors.name?.[0] ? (
                      <p
                        id={`${nameFieldId}-error`}
                        className="mt-1 text-xs font-medium text-red-700"
                      >
                        {fieldErrors.name[0]}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor={phoneFieldId}
                      className="block text-xs font-semibold uppercase tracking-[0.08em] text-graphite"
                    >
                      Phone / WhatsApp <span className="text-amber-800">*</span>
                    </label>
                    <input
                      id={phoneFieldId}
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      required
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (fieldErrors.phone) {
                          setFieldErrors((prev) => {
                            const next = { ...prev };
                            delete next.phone;
                            return next;
                          });
                        }
                      }}
                      placeholder="+91 98765 43210"
                      aria-invalid={Boolean(fieldErrors.phone)}
                      aria-describedby={fieldErrors.phone ? `${phoneFieldId}-error` : undefined}
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-graphite/15 bg-white px-3.5 py-2.5 font-mono text-sm text-graphite placeholder:text-slate-text/75 focus:border-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                    />
                    {fieldErrors.phone?.[0] ? (
                      <p
                        id={`${phoneFieldId}-error`}
                        className="mt-1 text-xs font-medium text-red-700"
                      >
                        {fieldErrors.phone[0]}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor={emailFieldId}
                      className="block text-xs font-semibold uppercase tracking-[0.08em] text-graphite"
                    >
                      Email <span className="font-normal text-slate-text">(Optional)</span>
                    </label>
                    <input
                      id={emailFieldId}
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldErrors.email) {
                          setFieldErrors((prev) => {
                            const next = { ...prev };
                            delete next.email;
                            return next;
                          });
                        }
                      }}
                      placeholder="you@company.com"
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? `${emailFieldId}-error` : undefined}
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-graphite/15 bg-white px-3.5 py-2.5 text-sm text-graphite placeholder:text-slate-text/75 focus:border-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                    />
                    {fieldErrors.email?.[0] ? (
                      <p
                        id={`${emailFieldId}-error`}
                        className="mt-1 text-xs font-medium text-red-700"
                      >
                        {fieldErrors.email[0]}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor={businessFieldId}
                      className="block text-xs font-semibold uppercase tracking-[0.08em] text-graphite"
                    >
                      Business / Organization{" "}
                      <span className="font-normal text-slate-text">(Optional)</span>
                    </label>
                    <input
                      id={businessFieldId}
                      name="businessName"
                      type="text"
                      autoComplete="organization"
                      value={businessName}
                      onChange={(e) => {
                        setBusinessName(e.target.value);
                        if (fieldErrors.businessName) {
                          setFieldErrors((prev) => {
                            const next = { ...prev };
                            delete next.businessName;
                            return next;
                          });
                        }
                      }}
                      placeholder="e.g. Gaya Heritage Cafe"
                      aria-invalid={Boolean(fieldErrors.businessName)}
                      aria-describedby={
                        fieldErrors.businessName ? `${businessFieldId}-error` : undefined
                      }
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-graphite/15 bg-white px-3.5 py-2.5 text-sm text-graphite placeholder:text-slate-text/75 focus:border-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                    />
                    {fieldErrors.businessName?.[0] ? (
                      <p
                        id={`${businessFieldId}-error`}
                        className="mt-1 text-xs font-medium text-red-700"
                      >
                        {fieldErrors.businessName[0]}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor={messageFieldId}
                    className="block text-xs font-semibold uppercase tracking-[0.08em] text-graphite"
                  >
                    Project Notes / Timeline{" "}
                    <span className="font-normal text-slate-text">(Optional)</span>
                  </label>
                  <textarea
                    id={messageFieldId}
                    name="message"
                    rows={3}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (fieldErrors.message) {
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next.message;
                          return next;
                        });
                      }
                    }}
                    placeholder="Share launch target date, city, number of NFC cards, or website requirements..."
                    aria-invalid={Boolean(fieldErrors.message)}
                    aria-describedby={fieldErrors.message ? `${messageFieldId}-error` : undefined}
                    className="mt-1.5 w-full rounded-xl border border-graphite/15 bg-white px-3.5 py-2.5 text-sm text-graphite placeholder:text-slate-text/75 focus:border-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                  />
                  {fieldErrors.message?.[0] ? (
                    <p
                      id={`${messageFieldId}-error`}
                      className="mt-1 text-xs font-medium text-red-700"
                    >
                      {fieldErrors.message[0]}
                    </p>
                  ) : null}
                </div>

                {/* Action Footer */}
                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-graphite/[0.08] pt-4">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleWhatsAppFallback("inquiry_modal_whatsapp")}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-graphite/15 bg-white px-4 py-2.5 text-sm font-medium text-graphite shadow-2xs transition-colors hover:bg-pearl prismatic-border-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                  >
                    <MessageCircle className="h-4 w-4 text-solar" aria-hidden="true" />
                    <span>Send on WhatsApp</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-text" aria-hidden="true" />
                  </a>

                  <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-graphite/12 bg-white/80 px-4 py-2.5 text-sm font-medium text-graphite transition-colors hover:bg-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-graphite px-5 py-2.5 text-sm font-medium text-pearl shadow-sm transition-colors hover:bg-graphite/90 disabled:opacity-60 prismatic-border-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin text-solar" aria-hidden="true" />
                          <span>Sending Inquiry...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4 text-solar" aria-hidden="true" />
                          <span>Submit Inquiry</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
