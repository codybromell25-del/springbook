-- Spring Notes — public, read-only share links for class cards.
-- A share is a short opaque token that resolves to one class. The website renders
-- the card at /c/{token} with the service-role key (anon never reads classes
-- directly), so RLS here only needs to cover the owner managing their own links.

create or replace function public.gen_share_token()
returns text
language sql
volatile
as $$
  -- 12 random bytes -> base64 (16 chars, no padding) -> URL-safe alphabet.
  select substring(
    replace(replace(encode(extensions.gen_random_bytes(12), 'base64'), '/', '_'), '+', '-')
    from 1 for 16
  );
$$;

create table public.class_shares (
  token text primary key default public.gen_share_token(),
  class_id uuid not null references public.classes (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index class_shares_class_id_idx on public.class_shares (class_id);
create index class_shares_owner_id_idx on public.class_shares (owner_id);

alter table public.class_shares enable row level security;

create policy "class_shares: owner all" on public.class_shares
  for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "class_shares: admin read" on public.class_shares
  for select
  using (public.is_admin());
