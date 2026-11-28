// Redeem an access code. Called by the app with the user's JWT.
// Validates the code, records the redemption, and grants access:
//  - RevenueCat promotional entitlement when REVENUECAT_SECRET_KEY is set (cross-platform), and
//  - always mirrors the entitlement onto public.profiles so the app can gate offline.
import { createClient } from "jsr:@supabase/supabase-js@2";

const ENTITLEMENT_ID = "pro";

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return json({ error: "Not signed in" }, 401);

  const url = Deno.env.get("SUPABASE_URL")!;
  const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const { data: userData, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userData.user) return json({ error: "Not signed in" }, 401);
  const user = userData.user;

  let body: { code?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Bad request" }, 400);
  }
  const code = (body.code ?? "").toUpperCase().replace(/\s+/g, "");
  if (code.length < 4) return json({ error: "Enter a code" }, 400);

  const { data: ac } = await admin.from("access_codes").select("*").eq("code", code).maybeSingle();
  if (!ac || !ac.active) return json({ error: "That code isn't valid" }, 404);
  if (ac.expires_at && new Date(ac.expires_at) < new Date()) return json({ error: "That code has expired" }, 410);
  if (ac.max_redemptions != null && ac.redemptions >= ac.max_redemptions) return json({ error: "That code has been used up" }, 410);

  const { error: redErr } = await admin.from("code_redemptions").insert({ code_id: ac.id, user_id: user.id });
  if (redErr) {
    if (redErr.code === "23505") return json({ error: "You've already used this code" }, 409);
    return json({ error: redErr.message }, 500);
  }
  await admin.from("access_codes").update({ redemptions: ac.redemptions + 1 }).eq("id", ac.id);

  const expiresAt = ac.grants_days ? new Date(Date.now() + ac.grants_days * 86400_000) : null;

  // RevenueCat promotional entitlement (one app_user_id = Supabase user id, works on iOS, Android and web)
  const rcKey = Deno.env.get("REVENUECAT_SECRET_KEY");
  if (rcKey) {
    const rcBody = expiresAt ? { end_time_ms: expiresAt.getTime() } : { duration: "lifetime" };
    const rc = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(user.id)}/entitlements/${ENTITLEMENT_ID}/promotional`, {
      method: "POST",
      headers: { Authorization: `Bearer ${rcKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(rcBody),
    });
    if (!rc.ok) console.error("RevenueCat grant failed", rc.status, await rc.text());
  }

  await admin
    .from("profiles")
    .update({ entitlement_source: "code", entitlement_expires_at: expiresAt?.toISOString() ?? null })
    .eq("id", user.id);

  return json({ ok: true, label: ac.label, expires_at: expiresAt?.toISOString() ?? null });
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}
