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
  const [savingSettings, setSavingSettings] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.status === 401) {
      setAuthenticated(false);
      setOverview(null);
      return;
    }
    const data = (await res.json().catch(() => null)) as
      | ({ ok: true } & AdminOverviewData)
      | null;
    if (data?.ok) {
      setAuthenticated(true);
      setOverview(data);
      setDraftConfig(data.config);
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
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setOverview(null);
    setDraftConfig(null);
  };

  const handleStatusChange = async (leadId: string, status: LeadStatus) => {
    const res = await fetch(`/api/admin/leads/${encodeURIComponent(leadId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadOverview();
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    const res = await fetch(`/api/admin/leads/${encodeURIComponent(leadId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadOverview();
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
        setSaveFeedback(data?.error ?? "Unable to save settings.");
        return;
      }
      if (data.config) setDraftConfig(data.config);
      setSaveFeedback("Saved & published to live website.");
      await loadOverview();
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
              className="soft-pill-btn inline-flex items-center gap-2 border border-white/65 bg-white/55 px-4 py-2 text-xs font-semibold text-graphite backdrop-blur-md"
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
                onClick={() => void loadOverview()}
                className="soft-pill-btn inline-flex min-h-[42px] items-center gap-1.5 border border-white/65 bg-white/55 px-4 py-2 text-xs font-semibold text-graphite backdrop-blur-md cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="soft-pill-btn inline-flex min-h-[42px] items-center gap-1.5 bg-graphite px-4 py-2 text-xs font-semibold text-pearl cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : null}
        </div>

        {!authChecked ? (
          <div className="glass-surface rounded-3xl p-8 text-center text-sm text-slate-text">
            Checking studio session...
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
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter owner passcode"
                className="w-full rounded-2xl border border-graphite/15 bg-white/75 px-4 py-3 text-sm text-graphite focus:border-graphite focus:outline-none"
              />
            </div>

            {authError ? (
              <p role="alert" className="mt-3 text-xs font-medium text-rose-700">
                {authError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={authLoading}
              className="mt-5 soft-pill-btn prismatic-border-hover inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-graphite px-5 py-3 text-sm font-semibold text-pearl cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4 text-solar" aria-hidden="true" />
              <span>{authLoading ? "Unlocking..." : "Unlock Studio Controls"}</span>
            </button>
          </form>
        ) : overview && draftConfig ? (
          <div className="space-y-8">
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
                              className="font-mono text-sm font-medium text-blue-700 underline"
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
                            className="soft-pill-btn inline-flex min-h-[38px] items-center gap-1.5 border border-graphite/15 bg-white px-3 py-1.5 text-xs font-semibold text-graphite"
                          >
                            <Phone className="h-3.5 w-3.5 text-solar" aria-hidden="true" />
                            <span>Call</span>
                          </a>

                          <a
                            href={waReply}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="soft-pill-btn inline-flex min-h-[38px] items-center gap-1.5 bg-graphite px-3 py-1.5 text-xs font-semibold text-pearl"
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
                            className="rounded-xl border border-graphite/15 bg-white px-2.5 py-2 font-mono text-xs text-graphite"
                          >
                            {LEAD_STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {st.toUpperCase()}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => void handleDeleteLead(lead.id)}
                            aria-label={`Delete lead ${lead.name}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-700 hover:bg-rose-600 hover:text-white cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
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
                  className="soft-pill-btn prismatic-border-hover inline-flex min-h-[44px] items-center gap-2 bg-graphite px-5 py-2.5 text-xs sm:text-sm font-semibold text-pearl cursor-pointer"
                >
                  <Save className="h-4 w-4 text-solar" aria-hidden="true" />
                  <span>{savingSettings ? "Saving..." : "Save & Publish Live"}</span>
                </button>
              </div>

              {saveFeedback ? (
                <p
                  role="status"
                  className="rounded-xl border border-emerald-600/25 bg-emerald-500/15 px-4 py-2 text-xs sm:text-sm font-semibold text-emerald-900"
                >
                  {saveFeedback}
                </p>
              ) : null}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Offer Banner Control */}
                <div className="rounded-2xl border border-white/65 bg-white/50 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm text-graphite">
                      Top Offer &amp; Launch Banner
                    </h3>
                    <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draftConfig.promoBanner.enabled}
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
                    className="w-full rounded-xl border border-graphite/15 bg-white/80 px-3 py-2 text-xs font-mono"
                  />
                  <input
                    type="text"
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
                    className="w-full rounded-xl border border-graphite/15 bg-white/80 px-3 py-2 text-sm"
                  />
                </div>

                {/* 10-Second Follow-Up Popup Control */}
                <div className="rounded-2xl border border-white/65 bg-white/50 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm text-graphite">
                      10-Second Callback Pop-Up
                    </h3>
                    <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draftConfig.followupPopup.enabled}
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
                    className="w-full rounded-xl border border-graphite/15 bg-white/80 px-3 py-2 text-sm"
                  />
                  <div className="flex items-center gap-3">
                    <label className="text-xs text-slate-text">Delay (seconds):</label>
                    <input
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
                      className="w-24 rounded-xl border border-graphite/15 bg-white/80 px-3 py-1.5 font-mono text-xs"
                    />
                    <label className="ml-auto inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draftConfig.starterBundles.enabled}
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
                        onClick={() => togglePortfolioHidden(item.id)}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-colors cursor-pointer ${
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
          </div>
        ) : null}
      </div>
    </div>
  );
}
