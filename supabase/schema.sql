-- ==============================================================================
-- Suryajyoti Digitals — Supabase Postgres Schema
-- Paste and run ONCE in: Supabase Dashboard → SQL Editor → New Query → Run
-- All tables lock down public anon access via RLS (server uses service_role key).
-- ==============================================================================

create table if not exists public.site_metrics (
  key text primary key,
  value bigint not null default 1,
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  json_value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.leads (
  id text primary key,
  name text not null,
  phone text not null,
  email text,
  business_name text,
  interest text,
  stations_json jsonb not null default '[]'::jsonb,
  estimate_label text,
  message text,
  source text not null default 'inquiry_modal',
  status text not null default 'new',
  created_at timestamptz not null default now(),
  constraint leads_status_check check (status in ('new', 'called', 'converted', 'archived')),
  constraint leads_source_check check (source in ('followup_popup', 'inquiry_modal', 'callback_strip'))
);

create index if not exists leads_created_at_idx on public.leads (created_at desc);

-- Atomic view counter RPC (safe under concurrent visitors on Vercel serverless)
create or replace function public.increment_total_views()
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  new_value bigint;
begin
  insert into public.site_metrics (key, value, updated_at)
  values ('total_views', 2, now())
  on conflict (key) do update
    set value = public.site_metrics.value + 1,
        updated_at = now()
  returning value into new_value;
  return new_value;
end;
$$;

-- Seed default metric & site config (safe to re-run)
insert into public.site_metrics (key, value, updated_at)
values ('total_views', 1, now())
on conflict (key) do nothing;

insert into public.site_settings (key, json_value, updated_at)
values (
  'site_config',
  '{
    "promoBanner": {
      "enabled": true,
      "badge": "STUDIO LAUNCH OFFER",
      "text": "Book 2+ services (Website + Maps + NFC Card) for 5%-10% bundle savings and 24-48h sample previews.",
      "ctaLabel": "Build Bundle"
    },
    "followupPopup": {
      "enabled": true,
      "delaySeconds": 10,
      "headline": "Get Free Samples & Pricing on Your Phone",
      "subheadline": "Leave your name & WhatsApp number. Our Gaya studio team will send relevant work samples and a quick estimate."
    },
    "starterBundles": {
      "enabled": true
    },
    "hiddenPortfolioIds": []
  }'::jsonb,
  now()
)
on conflict (key) do nothing;

-- Enable Row Level Security with zero public policies:
-- Only server-side requests using SUPABASE_SERVICE_ROLE_KEY can read/write.
alter table public.site_metrics enable row level security;
alter table public.site_settings enable row level security;
alter table public.leads enable row level security;

revoke all on function public.increment_total_views() from public, anon, authenticated;
grant execute on function public.increment_total_views() to service_role;
