-- Decor Adorne — owner dashboard schema.
-- Run once in the Supabase SQL editor (then run 0002_seed.sql).
--
-- Security model: RLS is ON for every table with NO policies, so the anon key
-- can read nothing. The website reads and writes only from server code with
-- the service-role key (src/lib/db.ts). Photos live in a public bucket.


-- ── Categories ───────────────────────────────────────────────────────────
create table if not exists public.rental_categories (
  slug        text primary key,
  label       text not null,
  blurb       text not null default '',
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

-- ── Rental items ─────────────────────────────────────────────────────────
create table if not exists public.rental_items (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  name          text not null,
  category      text not null references public.rental_categories(slug) on update cascade,
  price         integer not null check (price >= 0),          -- Naira, per item, per event
  sale_price    integer check (sale_price is null or sale_price >= 0),
  sale_ends_at  timestamptz,
  images        text[] not null default '{}',
  size          text,
  note          text,
  description   text not null default '',
  status        text not null default 'active' check (status in ('active', 'hidden')),
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists rental_items_category_idx on public.rental_items (category);

-- ── Promotions (N% off everything, or off one category, between dates) ──
create table if not exists public.promotions (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  percent_off  integer not null check (percent_off between 1 and 90),
  category     text references public.rental_categories(slug) on update cascade on delete cascade,
  starts_at    timestamptz,
  ends_at      timestamptz,
  active       boolean not null default true,
  show_banner  boolean not null default true,
  created_at   timestamptz not null default now()
);

-- ── Company info (single row) ────────────────────────────────────────────
create table if not exists public.site_settings (
  id          integer primary key default 1 check (id = 1),
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);
insert into public.site_settings (id, data) values (1, '{}'::jsonb) on conflict (id) do nothing;

-- ── Lock down: server (service role) only ────────────────────────────────
alter table public.rental_categories enable row level security;
alter table public.rental_items      enable row level security;
alter table public.promotions        enable row level security;
alter table public.site_settings     enable row level security;

-- Newer Supabase projects don't auto-grant table privileges; the service
-- role needs them explicitly or every query fails with 42501.
grant usage on schema public to service_role;
grant all on public.rental_categories, public.rental_items, public.promotions, public.site_settings
  to service_role;

-- ── Photo storage ────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('rental-images', 'rental-images', true)
on conflict (id) do update set public = true;
