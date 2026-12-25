"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  MessageCircle,
  Phone,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import type {
  LeadStatus,
  StudioLeadRecord,
  StudioSiteConfig,
} from "@/lib/studioDb";
import { buildWhatsAppInquiryUrl } from "@/lib/quotation";

interface AdminOverviewData {
  stats: {
    totalViews: number;
    totalLeads: number;
    newLeads: number;
    calledLeads: number;
    convertedLeads: number;
  };
  leads: StudioLeadRecord[];
  config: StudioSiteConfig;
  portfolioCatalog: Array<{
    id: string;
    title: string;
    category: string;
    mediaType: string;
  }>;
}

const LEAD_STATUS_OPTIONS: readonly LeadStatus[] = [
  "new",
  "called",
  "converted",
  "archived",
];

export default function AdminDashboardPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [draftConfig, setDraftConfig] = useState<StudioSiteConfig | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [confirmResetPwd, setConfirmResetPwd] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const handleChangePassword = async (event: FormEvent) => {
    event.preventDefault();
    setPasswordFeedback(null);
    if (newPassword.length < 8) {
      setPasswordFeedback({
        kind: "error",
        text: "New password must be at least 8 characters.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        kind: "error",
        text: "New passwords do not match.",
      });
      return;
    }
    setPasswordSaving(true);
    try {
      const res = await fetch("/api/admin/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        error?: string;
      } | null;
      if (!res.ok || !data?.ok) {
        setPasswordFeedback({
          kind: "error",
          text: data?.error ?? "Unable to update password.",
        });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordFeedback({
        kind: "success",
        text: data.message ?? "Admin password updated.",
      });
    } catch {
      setPasswordFeedback({
        kind: "error",
        text: "Network error while updating password.",
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleResetPasswordToEnv = async () => {
    setPasswordFeedback(null);
    setPasswordSaving(true);
    try {
      const res = await fetch("/api/admin/password", { method: "DELETE" });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        error?: string;
      } | null;
      if (!res.ok || !data?.ok) {
        setPasswordFeedback({
          kind: "error",
          text: data?.error ?? "Unable to reset password.",
        });
        return;
      }
      setConfirmResetPwd(false);
      setPasswordFeedback({
        kind: "success",
        text:
          data.message ??
          "Reset complete. Login now uses STUDIO_ADMIN_PASSCODE.",
      });
    } catch {
      setPasswordFeedback({
        kind: "error",
        text: "Network error while resetting password.",
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  const loadOverview = useCallback(async () => {
    setRefreshing(true);
    setActionError(null);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        setOverview(null);
        setDraftConfig(null);
        setConfirmDeleteId(null);
        setSaveFeedback(null);
        return;
      }
      if (!res.ok) {
        setActionError("Unable to refresh studio data. Please retry.");
        return;
      }
      const data = (await res.json().catch(() => null)) as
        | ({ ok: true } & AdminOverviewData)
        | null;
      if (data?.ok) {
        setAuthenticated(true);
        setOverview(data);
        setDraftConfig(data.config);
      } else {
        setActionError("Unexpected response while loading studio data.");
      }
    } catch {
      setActionError("Network error while loading studio data. Please retry.");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch("/api/admin/auth", { cache: "no-store" });
        const data = (await res.json().catch(() => null)) as {
          authenticated?: boolean;
        } | null;
        if (data?.authenticated) {
          setAuthenticated(true);
          await loadOverview();
        }
      } catch {
        setAuthError("Unable to verify session right now. Please try signing in.");
      } finally {
        setAuthChecked(true);
      }
    };
    void check();
  }, [loadOverview]);

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;
      if (!res.ok || !data?.ok) {
        setAuthError(data?.error ?? "Login failed.");
        return;
      }
      setPasscode("");
      setAuthenticated(true);
      await loadOverview();
    } catch {
      setAuthError("Network error while signing in. Please retry.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    setActionError(null);
    try {
      await fetch("/api/admin/auth", { method: "DELETE" });
    } catch {
      // Clear local session view even if request fails
    }
    setAuthenticated(false);
    setOverview(null);
    setDraftConfig(null);
    setConfirmDeleteId(null);
    setSaveFeedback(null);
  };

  const handleStatusChange = async (leadId: string, status: LeadStatus) => {
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/leads/${encodeURIComponent(leadId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        setActionError("Unable to update lead status. Refreshing list.");
      }
      await loadOverview();
    } catch {
      setActionError("Network error while updating lead status.");
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    if (confirmDeleteId !== leadId) {
      setConfirmDeleteId(leadId);
      return;
    }
    setConfirmDeleteId(null);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/leads/${encodeURIComponent(leadId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setActionError("Unable to delete lead right now. Please retry.");
        return;
      }
      await loadOverview();
    } catch {
      setActionError("Network error while deleting lead. Please retry.");
    }
  };

  const handleSaveSettings = async (event: FormEvent) => {
    event.preventDefault();
    if (!draftConfig) return;
    setSavingSettings(true);
    setSaveFeedback(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draftConfig),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        config?: StudioSiteConfig;
      } | null;
      if (!res.ok || !data?.ok) {
        setSaveFeedback({
          kind: "error",
          text: data?.error ?? "Unable to save settings.",
        });
        return;
      }
      if (data.config) setDraftConfig(data.config);
      setSaveFeedback({
        kind: "success",
        text: "Saved & published to live website.",
      });
      await loadOverview();
    } catch {
      setSaveFeedback({
        kind: "error",
        text: "Network error while saving settings. Please retry.",
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const togglePortfolioHidden = (id: string) => {
    if (!draftConfig) return;
    const isHidden = draftConfig.hiddenPortfolioIds.includes(id);
    const nextHidden = isHidden
      ? draftConfig.hiddenPortfolioIds.filter((item) => item !== id)
      : [...draftConfig.hiddenPortfolioIds, id];
    setDraftConfig({
      ...draftConfig,
      hiddenPortfolioIds: nextHidden,
    });
  };

  return (
    <div className="min-h-screen bg-apple-discover text-graphite">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="soft-pill-btn inline-flex min-h-[40px] items-center gap-2 border border-white/65 bg-white/55 px-4 py-2 text-xs font-semibold text-graphite backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
              <span>Back to Live Website</span>
            </Link>
            <h1 className="mt-4 font-display text-2xl sm:text-3xl font-bold tracking-tight text-graphite">
              Studio Owner Control Center
            </h1>
            <p className="mt-1 text-sm text-slate-text">
              View live website traffic, manage Name &amp; Phone callbacks, and control banners &amp; showcased work.
            </p>
          </div>

          {authenticated ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={refreshing}
                onClick={() => void loadOverview()}
                className="soft-pill-btn inline-flex min-h-[42px] items-center gap-1.5 border border-white/65 bg-white/55 px-4 py-2 text-xs font-semibold text-graphite backdrop-blur-md cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-solar ${refreshing ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="soft-pill-btn inline-flex min-h-[42px] items-center gap-1.5 bg-graphite px-4 py-2 text-xs font-semibold text-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
              >
                <LogOut className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : null}
        </div>

        {!authChecked ? (
          <div className="space-y-6" aria-busy="true" aria-label="Checking studio session">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((slot) => (
                <div
                  key={slot}
                  className="glass-surface h-24 rounded-2xl p-5 animate-pulse"
                />
              ))}
            </div>
            <div className="glass-surface h-48 rounded-3xl p-6 animate-pulse" />
          </div>
        ) : !authenticated ? (
          <form
            onSubmit={handleLogin}
            className="glass-surface mx-auto max-w-md rounded-3xl p-6 sm:p-8 shadow-xl"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-graphite text-pearl mb-4">
              <Lock className="h-5 w-5 text-solar" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl font-semibold text-graphite">
              Owner Sign In
            </h2>
            <p className="mt-1 text-sm text-slate-text">
              Enter your private Studio Admin passcode (configured in your server environment).
            </p>

            <div className="mt-5">
              <label
                htmlFor="admin-passcode"
                className="block font-mono text-xs uppercase tracking-[0.12em] text-slate-text mb-1.5"
              >
                Studio Passcode
              </label>
              <input
                id="admin-passcode"
                type="password"
                required
                autoComplete="current-password"
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  if (authError) setAuthError(null);
                }}
                aria-invalid={Boolean(authError)}
                aria-describedby={authError ? "admin-auth-error" : undefined}
                placeholder="Enter owner passcode"
                className="w-full rounded-2xl border border-graphite/15 bg-white/75 px-4 py-3 text-sm text-graphite focus:border-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
              />
            </div>

            {authError ? (
              <p id="admin-auth-error" role="alert" className="mt-3 text-xs font-medium text-rose-700">
                {authError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={authLoading}
              className="mt-5 soft-pill-btn prismatic-border-hover inline-flex min-h-[48px] w-full items-center justify-center gap-2 bg-graphite px-5 py-3 text-sm font-semibold text-pearl cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
            >
              <ShieldCheck className="h-4 w-4 text-solar" aria-hidden="true" />
              <span>{authLoading ? "Unlocking..." : "Unlock Studio Controls"}</span>
            </button>
          </form>
        ) : overview && draftConfig ? (
          <div className="space-y-8">
            {actionError ? (
              <p
                role="alert"
                className="rounded-2xl border border-rose-500/30 bg-rose-50/90 px-4 py-3 text-xs sm:text-sm font-medium text-rose-800"
              >
                {actionError}
              </p>
            ) : null}

            {/* Live Traffic & Leads KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="glass-surface rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-text text-xs font-mono uppercase">
                  <span>Total Views</span>
                  <Eye className="h-4 w-4 text-solar" aria-hidden="true" />
                </div>
                <p className="mt-2 font-mono tabular-nums text-3xl font-bold text-graphite">
                  {overview.stats.totalViews.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="glass-surface rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-text text-xs font-mono uppercase">
                  <span>All Leads</span>
                  <Users className="h-4 w-4 text-solar" aria-hidden="true" />
                </div>
                <p className="mt-2 font-mono tabular-nums text-3xl font-bold text-graphite">
                  {overview.stats.totalLeads}
                </p>
              </div>
              <div className="glass-surface rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-text text-xs font-mono uppercase">
                  <span>Need Follow-Up</span>
                  <Phone className="h-4 w-4 text-amber-600" aria-hidden="true" />
                </div>
                <p className="mt-2 font-mono tabular-nums text-3xl font-bold text-amber-700">
                  {overview.stats.newLeads}
                </p>
              </div>
              <div className="glass-surface rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-text text-xs font-mono uppercase">
                  <span>Converted</span>
                  <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                </div>
                <p className="mt-2 font-mono tabular-nums text-3xl font-bold text-emerald-700">
                  {overview.stats.convertedLeads}
                </p>
              </div>
            </div>

            {/* Lead Inbox (Name + Phone Callbacks & Quote Requests) */}
            <section className="glass-surface rounded-3xl p-5 sm:p-7">
              <h2 className="font-display text-lg sm:text-xl font-bold text-graphite">
                Visitor Callbacks &amp; Project Inquiries ({overview.leads.length})
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-text">
                Every visitor who submits their Name &amp; Phone in the 10-second pop-up or project quote modal appears here.
              </p>

              {overview.leads.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-graphite/10 bg-white/45 p-6 text-center text-sm text-slate-text">
                  No visitor callbacks or inquiries recorded yet.
                </div>
              ) : (
                <div className="mt-5 space-y-3">
                  {overview.leads.map((lead) => {
                    const waReply = buildWhatsAppInquiryUrl(
                      { stationIds: [] },
                      {
                        note: `Hi ${lead.name}, following up from Suryajyoti Digitals regarding your request (${lead.interest ?? lead.estimateLabel ?? "Studio Services"}) [Ref: ${lead.id}].`,
                      },
                    );
                    return (
                      <div
                        key={lead.id}
                        className="rounded-2xl border border-white/65 bg-white/55 backdrop-blur-md p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-semibold text-amber-800 bg-amber-500/15 px-2 py-0.5 rounded-full">
                              {lead.id}
                            </span>
                            <span className="font-semibold text-base text-graphite">
                              {lead.name}
                            </span>
                            <a
                              href={`tel:${lead.phone}`}
                              className="rounded-sm font-mono text-sm font-medium text-blue-700 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                            >
                              {lead.phone}
                            </a>
                            <span className="font-mono text-[10px] uppercase tracking-[0.12em] rounded-full border border-graphite/12 bg-white/70 px-2 py-0.5 text-slate-text">
                              {lead.source === "followup_popup"
                                ? "10s Callback Popup"
                                : "Package Inquiry"}
                            </span>
                          </div>

                          <p className="text-xs sm:text-sm text-slate-text">
                            {lead.interest ?? "Studio Estimate"}{" "}
                            {lead.estimateLabel ? `· ${lead.estimateLabel}` : ""}{" "}
                            {lead.businessName ? `· ${lead.businessName}` : ""}
                          </p>
                          {lead.message ? (
                            <p className="text-xs text-graphite/80">{lead.message}</p>
                          ) : null}
                          <p className="font-mono text-[11px] text-slate-text">
                            {new Date(lead.createdAt).toLocaleString("en-IN")}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <a
                            href={`tel:${lead.phone}`}
                            className="soft-pill-btn inline-flex min-h-[40px] items-center gap-1.5 border border-graphite/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                          >
                            <Phone className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                            <span>Call</span>
                          </a>

                          <a
                            href={waReply}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="soft-pill-btn inline-flex min-h-[40px] items-center gap-1.5 bg-graphite px-3.5 py-1.5 text-xs font-semibold text-pearl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                          >
                            <MessageCircle className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                            <span>WhatsApp</span>
                          </a>

                          <select
                            aria-label={`Status for ${lead.name}`}
                            value={lead.status}
                            onChange={(e) =>
                              void handleStatusChange(
                                lead.id,
                                e.target.value as LeadStatus,
                              )
                            }
                            className="min-h-[40px] rounded-xl border border-graphite/15 bg-white px-2.5 py-2 font-mono text-xs text-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                          >
                            {LEAD_STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {st.toUpperCase()}
                              </option>
                            ))}
                          </select>

                          {confirmDeleteId === lead.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleDeleteLead(lead.id)}
                                className="inline-flex min-h-[40px] items-center rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="inline-flex min-h-[40px] items-center rounded-xl border border-graphite/15 bg-white px-3 text-xs font-medium text-graphite hover:bg-pearl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleDeleteLead(lead.id)}
                              aria-label={`Delete lead ${lead.name}`}
                              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-700 hover:bg-rose-600 hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Live Site Controls Form */}
            <form
              onSubmit={handleSaveSettings}
              className="glass-surface rounded-3xl p-5 sm:p-7 space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="inline-flex items-center gap-2 font-display text-lg sm:text-xl font-bold text-graphite">
                    <Sparkles className="h-5 w-5 text-solar" aria-hidden="true" />
                    <span>Live Website Controls</span>
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-slate-text">
                    Turn offers, starter bundles, popup prompts, and showcased works on or off instantly.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="soft-pill-btn prismatic-border-hover inline-flex min-h-[48px] items-center gap-2 bg-graphite px-5 py-2.5 text-xs sm:text-sm font-semibold text-pearl cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                >
                  <Save className="h-4 w-4 text-solar" aria-hidden="true" />
                  <span>{savingSettings ? "Saving..." : "Save & Publish Live"}</span>
                </button>
              </div>

              {saveFeedback ? (
                <p
                  role={saveFeedback.kind === "error" ? "alert" : "status"}
                  className={`rounded-xl border px-4 py-2 text-xs sm:text-sm font-semibold ${
                    saveFeedback.kind === "error"
                      ? "border-rose-500/30 bg-rose-50/90 text-rose-800"
                      : "border-emerald-600/25 bg-emerald-500/15 text-emerald-900"
                  }`}
                >
                  {saveFeedback.text}
                </p>
              ) : null}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Offer Banner Control */}
                <div className="rounded-2xl border border-white/65 bg-white/50 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm text-graphite">
                      Top Offer &amp; Launch Banner
                    </h3>
                    <label className="inline-flex min-h-[40px] items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draftConfig.promoBanner.enabled}
                        className="h-4 w-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                        onChange={(e) =>
                          setDraftConfig({
                            ...draftConfig,
                            promoBanner: {
                              ...draftConfig.promoBanner,
                              enabled: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>Enabled</span>
                    </label>
                  </div>

                  <input
                    type="text"
                    aria-label="Top offer banner badge label"
                    value={draftConfig.promoBanner.badge}
                    onChange={(e) =>
                      setDraftConfig({
                        ...draftConfig,
                        promoBanner: {
                          ...draftConfig.promoBanner,
                          badge: e.target.value,
                        },
                      })
                    }
                    placeholder="Badge label"
                    className="w-full rounded-xl border border-graphite/15 bg-white/80 px-3 py-2 text-xs font-mono focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                  />
                  <input
                    type="text"
                    aria-label="Top offer banner message text"
                    value={draftConfig.promoBanner.text}
                    onChange={(e) =>
                      setDraftConfig({
                        ...draftConfig,
                        promoBanner: {
                          ...draftConfig.promoBanner,
                          text: e.target.value,
                        },
                      })
                    }
                    placeholder="Offer text shown on website"
                    className="w-full rounded-xl border border-graphite/15 bg-white/80 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                  />
                </div>

                {/* 10-Second Follow-Up Popup Control */}
                <div className="rounded-2xl border border-white/65 bg-white/50 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm text-graphite">
                      10-Second Callback Pop-Up
                    </h3>
                    <label className="inline-flex min-h-[40px] items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draftConfig.followupPopup.enabled}
                        className="h-4 w-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                        onChange={(e) =>
                          setDraftConfig({
                            ...draftConfig,
                            followupPopup: {
                              ...draftConfig.followupPopup,
                              enabled: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>Enabled</span>
                    </label>
                  </div>

                  <input
                    type="text"
                    aria-label="Callback popup headline"
                    value={draftConfig.followupPopup.headline}
                    onChange={(e) =>
                      setDraftConfig({
                        ...draftConfig,
                        followupPopup: {
                          ...draftConfig.followupPopup,
                          headline: e.target.value,
                        },
                      })
                    }
                    placeholder="Popup headline"
                    className="w-full rounded-xl border border-graphite/15 bg-white/80 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <label htmlFor="admin-popup-delay" className="text-xs text-slate-text">
                      Delay (seconds):
                    </label>
                    <input
                      id="admin-popup-delay"
                      type="number"
                      min={3}
                      max={120}
                      value={draftConfig.followupPopup.delaySeconds}
                      onChange={(e) =>
                        setDraftConfig({
                          ...draftConfig,
                          followupPopup: {
                            ...draftConfig.followupPopup,
                            delaySeconds: Number(e.target.value) || 10,
                          },
                        })
                      }
                      className="w-24 rounded-xl border border-graphite/15 bg-white/80 px-3 py-1.5 font-mono text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                    />
                    <label className="sm:ml-auto inline-flex min-h-[40px] items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draftConfig.starterBundles.enabled}
                        className="h-4 w-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                        onChange={(e) =>
                          setDraftConfig({
                            ...draftConfig,
                            starterBundles: { enabled: e.target.checked },
                          })
                        }
                      />
                      <span>Show Starter Bundles</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Showcase Visibility Matrix */}
              <div className="rounded-2xl border border-white/65 bg-white/50 p-4">
                <h3 className="font-semibold text-sm text-graphite mb-3">
                  Showcase Work Visibility (Show / Hide Items Live)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {overview.portfolioCatalog.map((item) => {
                    const isHidden = draftConfig.hiddenPortfolioIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={!isHidden}
                        onClick={() => togglePortfolioHidden(item.id)}
                        className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite ${
                          isHidden
                            ? "border-graphite/10 bg-white/30 text-slate-text opacity-65"
                            : "border-white/75 bg-white/80 text-graphite shadow-2xs"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{item.title}</p>
                          <p className="font-mono text-[10px] text-slate-text truncate">
                            {item.category}
                          </p>
                        </div>
                        {isHidden ? (
                          <EyeOff className="h-4 w-4 shrink-0 text-slate-text" />
                        ) : (
                          <Eye className="h-4 w-4 shrink-0 text-emerald-600" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </form>

            {/* Security & Change Password Card */}
            <form
              onSubmit={handleChangePassword}
              className="glass-surface rounded-3xl p-5 sm:p-7 space-y-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="inline-flex items-center gap-2 font-display text-lg sm:text-xl font-bold text-graphite">
                    <Lock className="h-5 w-5 text-solar" aria-hidden="true" />
                    <span>Admin Password &amp; Security</span>
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-slate-text">
                    Change your passcode anytime. Stored as a salted scrypt hash — never plaintext.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPasswords((v) => !v)}
                  className="soft-pill-btn inline-flex min-h-[40px] items-center gap-1.5 border border-graphite/15 bg-white px-3.5 text-xs font-medium text-graphite cursor-pointer"
                >
                  {showPasswords ? (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{showPasswords ? "Hide" : "Show"}</span>
                </button>
              </div>

              {passwordFeedback ? (
                <p
                  role={passwordFeedback.kind === "error" ? "alert" : "status"}
                  className={`rounded-xl border px-4 py-2 text-xs sm:text-sm font-semibold ${
                    passwordFeedback.kind === "error"
                      ? "border-rose-500/30 bg-rose-50/90 text-rose-800"
                      : "border-emerald-600/25 bg-emerald-500/15 text-emerald-900"
                  }`}
                >
                  {passwordFeedback.text}
                </p>
              ) : null}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <label className="space-y-1.5 text-xs font-semibold text-graphite">
                  <span>Current Password</span>
                  <input
                    type={showPasswords ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current passcode"
                    className="w-full min-h-[44px] rounded-xl border border-graphite/15 bg-white/85 px-3.5 text-sm font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                  />
                </label>

                <label className="space-y-1.5 text-xs font-semibold text-graphite">
                  <span>New Password (min 8 chars)</span>
                  <input
                    type={showPasswords ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Strong new passcode"
                    className="w-full min-h-[44px] rounded-xl border border-graphite/15 bg-white/85 px-3.5 text-sm font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                  />
                </label>

                <label className="space-y-1.5 text-xs font-semibold text-graphite">
                  <span>Confirm New Password</span>
                  <input
                    type={showPasswords ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new passcode"
                    className="w-full min-h-[44px] rounded-xl border border-graphite/15 bg-white/85 px-3.5 text-sm font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    disabled={passwordSaving}
                    className="soft-pill-btn prismatic-border-hover inline-flex min-h-[46px] items-center gap-2 bg-graphite px-5 text-xs sm:text-sm font-semibold text-pearl cursor-pointer disabled:opacity-60"
                  >
                    <ShieldCheck className="h-4 w-4 text-solar" aria-hidden="true" />
                    <span>{passwordSaving ? "Updating..." : "Update Password"}</span>
                  </button>

                  {confirmResetPwd ? (
                    <span className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={passwordSaving}
                        onClick={() => void handleResetPasswordToEnv()}
                        className="inline-flex min-h-[42px] items-center rounded-xl bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                      >
                        Confirm Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetPwd(false)}
                        className="inline-flex min-h-[42px] items-center rounded-xl border border-graphite/15 bg-white px-3 text-xs font-medium text-graphite cursor-pointer"
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmResetPwd(true)}
                      className="inline-flex min-h-[42px] items-center rounded-xl border border-graphite/15 bg-white/75 px-3.5 text-xs font-medium text-slate-text hover:text-graphite cursor-pointer"
                    >
                      Reset to Server Default
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-slate-text">
                  Forgot it later? Delete the <code className="font-mono">admin_auth</code> row in Supabase SQL Editor to restore <code className="font-mono">STUDIO_ADMIN_PASSCODE</code>.
                </p>
              </div>
            </form>
          </div>
        ) : null}
      </div>
    </div>
  );
}
