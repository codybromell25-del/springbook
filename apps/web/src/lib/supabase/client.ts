"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./env";

let cached: SupabaseClient | null = null;

/** Browser client (cookie-based session shared with the server). Null when env is missing. */
export function getBrowserSupabase(): SupabaseClient | null {
  const env = getSupabaseEnv();
  if (!env) return null;
  if (!cached) cached = createBrowserClient(env.url, env.key);
  return cached;
}
