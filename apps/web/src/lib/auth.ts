import "server-only";

import { getServerSupabase } from "@/lib/supabase/server";
import { roleFromToken, type AppRole } from "@/lib/supabase/jwt";

export type SessionUser = {
  id: string;
  email: string | null;
  role: AppRole;
};

/**
 * Current signed-in user, or null. Validates the session against Supabase
 * (getUser) and reads the role from the access token's user_role claim.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await getServerSupabase();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return {
    id: user.id,
    email: user.email ?? null,
    role: roleFromToken(session?.access_token),
  };
}

/** Throws unless the caller is a signed-in admin. For use inside server actions. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    throw new Error("Not authorised.");
  }
  return user;
}
