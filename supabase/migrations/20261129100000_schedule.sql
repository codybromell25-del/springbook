-- Schedule: recurring slots per studio generate sessions; sessions carry the money.
-- class_logs (taught classes) become sessions with a status, so "expected" vs "confirmed" is one table.

create type public.session_status as enum ('planned', 'taught', 'cancelled', 'covered');

-- ---------------------------------------------------------------------------
-- Recurring weekly slots
-- ---------------------------------------------------------------------------
create table public.schedule_slots (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  studio_id uuid not null references public.studios (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6), -- 0 = Sunday (JS getDay)
  start_time time not null,
  length_min integer not null default 55,
  apparatus public.apparatus not null default 'reformer',
  title text, -- e.g. "Reformer Flow" (what the studio calls it)
  default_class_id uuid references public.classes (id) on delete set null,
  pay_cents integer, -- override; null = studio rate at generation time
  starts_on date not null default current_date,
  ends_on date, -- null = ongoing; set when a class is lost
  calendar_event_id text, -- device/Google event this slot was imported from
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index schedule_slots_owner_idx on public.schedule_slots (owner_id, weekday);

-- ---------------------------------------------------------------------------
-- Sessions: class_logs grows into the single source of truth for money
-- ---------------------------------------------------------------------------
alter table public.class_logs
  add column status public.session_status not null default 'taught',
  add column slot_id uuid references public.schedule_slots (id) on delete set null,
  add column scheduled_at timestamptz,
  add column title text,
  add column cancellation_fee_cents integer not null default 0,
  add column cancelled_reason text,
  add column calendar_event_id text,
  add column confirmed_at timestamptz,
  -- Dublin-local date, stored so it can be indexed (timestamptz::date isn't immutable)
  add column scheduled_on date generated always as ((timezone('Europe/Dublin', scheduled_at))::date) stored;

-- Existing rows were all taught classes.
update public.class_logs set scheduled_at = taught_at, confirmed_at = created_at where scheduled_at is null;

-- One generated session per slot per date (idempotent generation).
create unique index class_logs_slot_date_idx on public.class_logs (slot_id, scheduled_on) where slot_id is not null;
create index class_logs_owner_sched_idx on public.class_logs (owner_id, scheduled_at);

comment on table public.class_logs is 'Sessions: planned (from schedule), taught (money owed), cancelled (optional fee), covered (someone else taught; no pay).';

-- Money views ---------------------------------------------------------------
-- Amount a session is worth to the instructor given its status.
create or replace function public.session_value_cents(l public.class_logs)
returns integer language sql immutable as $$
  select case l.status
    when 'taught' then l.pay_cents
    when 'planned' then l.pay_cents
    when 'cancelled' then l.cancellation_fee_cents
    else 0 end;
$$;

-- ---------------------------------------------------------------------------
-- Generate sessions for a user's slots over a date range (called by the app / cron)
-- ---------------------------------------------------------------------------
create or replace function public.generate_sessions(p_owner uuid, p_from date, p_to date)
returns integer
language plpgsql
security definer set search_path = public
as $$
declare
  inserted integer := 0;
  s record;
  d date;
begin
  -- only the owner (or an admin) may generate for an owner
  if auth.uid() is distinct from p_owner and not public.is_admin() then
    raise exception 'not allowed';
  end if;
  for s in
    select sl.*, st.pay_rate_cents, st.currency
    from public.schedule_slots sl
    join public.studios st on st.id = sl.studio_id
    where sl.owner_id = p_owner
      and sl.starts_on <= p_to
      and (sl.ends_on is null or sl.ends_on >= p_from)
  loop
    d := greatest(p_from, s.starts_on);
    -- advance to the first matching weekday
    d := d + ((s.weekday - extract(dow from d)::int + 7) % 7);
    while d <= p_to and (s.ends_on is null or d <= s.ends_on) loop
      insert into public.class_logs
        (owner_id, studio_id, slot_id, class_id, status, scheduled_at, taught_at, length_min,
         pay_cents, currency, title)
      values
        (p_owner, s.studio_id, s.id, s.default_class_id, 'planned',
         (d + s.start_time) at time zone 'Europe/Dublin',
         (d + s.start_time) at time zone 'Europe/Dublin',
         s.length_min, coalesce(s.pay_cents, s.pay_rate_cents), s.currency, s.title)
      on conflict do nothing;
      if found then inserted := inserted + 1; end if;
      d := d + 7;
    end loop;
  end loop;
  return inserted;
end;
$$;

grant execute on function public.generate_sessions(uuid, date, date) to authenticated;

-- When a slot is ended early, drop its future planned sessions.
create or replace function public.trim_slot_sessions()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.ends_on is not null and (old.ends_on is null or new.ends_on < old.ends_on) then
    delete from public.class_logs
     where slot_id = new.id and status = 'planned' and scheduled_on > new.ends_on;
  end if;
  return new;
end; $$;
create trigger schedule_slots_trim after update of ends_on on public.schedule_slots
  for each row execute function public.trim_slot_sessions();

create trigger set_updated_at before update on public.schedule_slots for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Calendar feed tokens (webcal subscription)
-- ---------------------------------------------------------------------------
create table public.calendar_feeds (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  token text not null unique default substring(replace(replace(encode(extensions.gen_random_bytes(18), 'base64'), '/', '_'), '+', '-') from 1 for 24),
  created_at timestamptz not null default now(),
  rotated_at timestamptz
);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.schedule_slots enable row level security;
alter table public.calendar_feeds enable row level security;
create policy "schedule_slots: owner all" on public.schedule_slots for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "schedule_slots: admin read" on public.schedule_slots for select using (public.is_admin());
create policy "calendar_feeds: owner all" on public.calendar_feeds for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
