-- Spring Notes — initial schema
-- Conventions: every user-owned table has owner_id uuid -> auth.users and RLS "owner or admin".
-- Springs are stored as abstract weights (jsonb {very_light,light,medium,heavy} -> count);
-- each studio has a reformer brand so the app renders that brand's colours.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Roles & profiles
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('admin', 'instructor');
create type public.account_status as enum ('active', 'suspended');
create type public.entitlement_source as enum ('none', 'trial', 'store', 'stripe', 'code', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  trading_name text,
  address text,
  iban text,
  bic text,
  vat_registered boolean not null default false,
  vat_number text,
  invoice_prefix text not null default 'SN',
  next_invoice_number integer not null default 1,
  status public.account_status not null default 'active',
  -- mirror of RevenueCat entitlement, written by webhook / redeem function; app treats RevenueCat SDK as truth when online
  entitlement_source public.entitlement_source not null default 'none',
  entitlement_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'instructor'
);

-- Auth hook: stamp role into the JWT so RLS and the apps can read it without a query.
create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
as $$
declare
  claims jsonb;
  user_role public.app_role;
begin
  select role into user_role from public.user_roles where user_id = (event->>'user_id')::uuid;
  claims := event->'claims';
  claims := jsonb_set(claims, '{user_role}', to_jsonb(coalesce(user_role::text, 'instructor')));
  event := jsonb_set(event, '{claims}', claims);
  return event;
end;
$$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.custom_access_token_hook to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook from authenticated, anon, public;
grant all on table public.user_roles to supabase_auth_admin;

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() ->> 'user_role') = 'admin', false);
$$;

-- Create profile + role row on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'));
  insert into public.user_roles (user_id, role) values (new.id, 'instructor');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- updated_at helper
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

-- ---------------------------------------------------------------------------
-- Studios (where the instructor teaches) — pay rate + reformer brand live here
-- ---------------------------------------------------------------------------
create type public.reformer_brand as enum ('balanced_body', 'merrithew', 'generic');

create table public.studios (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  address text,
  contact_email text,
  pay_rate_cents integer not null default 0,
  currency text not null default 'EUR',
  reformer_brand public.reformer_brand not null default 'generic',
  colour text, -- optional accent used in lists
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Exercise library — seeded rows have owner_id null (global, read-only); user copies/edits are owned
-- ---------------------------------------------------------------------------
create type public.apparatus as enum ('mat', 'reformer');
create type public.level as enum ('beginner', 'intermediate', 'advanced');

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete cascade, -- null = starter library
  source_id uuid references public.exercises (id) on delete set null, -- user copy of a starter exercise
  name text not null,
  apparatus public.apparatus not null,
  level public.level not null default 'beginner',
  movement_pattern text, -- e.g. 'footwork', 'abdominals', 'back extension', 'standing'
  default_duration_sec integer not null default 120,
  springs jsonb, -- {"light":1,"medium":2} ; null for mat
  bar text,
  headrest text,
  straps text,
  setup text,
  why text,
  cues text[] not null default '{}',
  progressions text,
  regressions text,
  media_paths text[] not null default '{}', -- Supabase Storage paths
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index exercises_owner_idx on public.exercises (owner_id);
create index exercises_apparatus_idx on public.exercises (apparatus);

-- ---------------------------------------------------------------------------
-- Classes (plans) and their ordered items
-- ---------------------------------------------------------------------------
create type public.block_kind as enum ('warm_up', 'centre', 'standing', 'finish', 'custom');

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  apparatus public.apparatus not null,
  level public.level not null default 'beginner',
  length_min integer not null default 55,
  studio_id uuid references public.studios (id) on delete set null,
  series_id uuid, -- groups a 6-week block
  series_week integer,
  notes text, -- pre-class notes / focus
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index classes_owner_idx on public.classes (owner_id);

create table public.class_items (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  exercise_id uuid references public.exercises (id) on delete set null,
  block public.block_kind not null default 'custom',
  block_label text,
  position integer not null, -- order within class
  name text not null, -- snapshot so the plan survives library edits
  duration_sec integer not null default 120,
  springs jsonb,
  bar text,
  headrest text,
  straps text,
  cues text[] not null default '{}',
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index class_items_class_idx on public.class_items (class_id, position);

-- ---------------------------------------------------------------------------
-- Class logs: "I taught this" -> money accrues + after-class notes
-- ---------------------------------------------------------------------------
create table public.class_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  class_id uuid references public.classes (id) on delete set null,
  studio_id uuid not null references public.studios (id) on delete restrict,
  taught_at timestamptz not null default now(),
  length_min integer not null default 55,
  headcount integer,
  pay_cents integer not null, -- snapshot of studio rate at the time
  currency text not null default 'EUR',
  what_worked text,
  next_time text,
  invoice_id uuid, -- set when invoiced
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index class_logs_owner_month_idx on public.class_logs (owner_id, taught_at);
create index class_logs_studio_idx on public.class_logs (studio_id);

-- ---------------------------------------------------------------------------
-- Invoices
-- ---------------------------------------------------------------------------
create type public.invoice_status as enum ('draft', 'sent', 'paid', 'void');

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  studio_id uuid not null references public.studios (id) on delete restrict,
  number text not null, -- e.g. SN-0007
  period_start date not null,
  period_end date not null,
  issued_at date not null default current_date,
  due_at date,
  total_cents integer not null default 0,
  currency text not null default 'EUR',
  status public.invoice_status not null default 'draft',
  pdf_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, number)
);
alter table public.class_logs
  add constraint class_logs_invoice_fk foreign key (invoice_id) references public.invoices (id) on delete set null;

-- ---------------------------------------------------------------------------
-- Access codes (free trial / partner studios / beta) — admin-managed
-- ---------------------------------------------------------------------------
create table public.access_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  label text, -- e.g. "Dublin beta Jan 2027"
  grants_days integer, -- null = lifetime
  max_redemptions integer,
  redemptions integer not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.code_redemptions (
  id uuid primary key default gen_random_uuid(),
  code_id uuid not null references public.access_codes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  redeemed_at timestamptz not null default now(),
  unique (code_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Website waitlist
-- ---------------------------------------------------------------------------
create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['profiles','studios','exercises','classes','class_items','class_logs','invoices']
  loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.studios enable row level security;
alter table public.exercises enable row level security;
alter table public.classes enable row level security;
alter table public.class_items enable row level security;
alter table public.class_logs enable row level security;
alter table public.invoices enable row level security;
alter table public.access_codes enable row level security;
alter table public.code_redemptions enable row level security;
alter table public.waitlist enable row level security;

-- profiles: own row, or admin (entitlement columns are only written server-side)
create policy "profiles: own or admin read" on public.profiles for select using (auth.uid() = id or public.is_admin());
create policy "profiles: own update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles: admin update" on public.profiles for update using (public.is_admin());

-- user_roles: readable by self/admin; only admin may change (service key bypasses anyway)
create policy "user_roles: self or admin read" on public.user_roles for select using (auth.uid() = user_id or public.is_admin());
create policy "user_roles: admin write" on public.user_roles for all using (public.is_admin()) with check (public.is_admin());

-- generic owner policies
do $$
declare t text;
begin
  foreach t in array array['studios','classes','class_items','class_logs','invoices']
  loop
    execute format('create policy "%1$s: owner all" on public.%1$I for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id)', t);
    execute format('create policy "%1$s: admin read" on public.%1$I for select using (public.is_admin())', t);
  end loop;
end $$;

-- exercises: starter library (owner_id null) readable by everyone signed in; own rows fully; admin manages starter rows
create policy "exercises: read starter or own" on public.exercises for select
  using (owner_id is null or auth.uid() = owner_id or public.is_admin());
create policy "exercises: owner write" on public.exercises for insert with check (auth.uid() = owner_id);
create policy "exercises: owner update" on public.exercises for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "exercises: owner delete" on public.exercises for delete using (auth.uid() = owner_id);
create policy "exercises: admin all" on public.exercises for all using (public.is_admin()) with check (public.is_admin());

-- access codes: admin only (redemption happens in an edge function with the service key)
create policy "access_codes: admin all" on public.access_codes for all using (public.is_admin()) with check (public.is_admin());
create policy "code_redemptions: self read" on public.code_redemptions for select using (auth.uid() = user_id or public.is_admin());

-- waitlist: anyone may insert (website form); only admin reads
create policy "waitlist: public insert" on public.waitlist for insert to anon, authenticated with check (true);
create policy "waitlist: admin read" on public.waitlist for select using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Storage bucket for exercise media (private; path = {owner_id}/...)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('media', 'media', false) on conflict do nothing;

create policy "media: owner read" on storage.objects for select
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "media: owner write" on storage.objects for insert
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "media: owner update" on storage.objects for update
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "media: owner delete" on storage.objects for delete
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
