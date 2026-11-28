"use client";

import { getBrowserSupabase } from "@/lib/supabase/client";

/** Opens the in-browser app and hands over the current session via the URL hash. */
export function OpenAppButton({ className = "" }: { className?: string }) {
  async function open() {
    const supabase = getBrowserSupabase();
    const { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
    const s = data.session;
    const hash = s
      ? `#access_token=${encodeURIComponent(s.access_token)}&refresh_token=${encodeURIComponent(s.refresh_token)}&expires_in=${s.expires_in}&token_type=bearer&type=handoff`
      : "";
    window.location.assign(`/app${hash}`);
  }
  return (
    <button type="button" onClick={open} className={`btn btn-primary ${className}`}>
      Open the app
    </button>
  );
}
