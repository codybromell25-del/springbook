-- The custom access token hook runs as supabase_auth_admin, which is subject to RLS.
-- Without this policy the hook can't see user_roles and every token gets the default role.
create policy "user_roles: auth admin read" on public.user_roles
  for select to supabase_auth_admin using (true);
