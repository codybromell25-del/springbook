// Permanently delete the signed-in user's account (App Store 5.1.1(v) / Google Play requirement).
// Cascades through profiles, studios, classes, logs, invoices via FK on delete cascade.
import { createClient } from "jsr:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return new Response("Not signed in", { status: 401 });

  const url = Deno.env.get("SUPABASE_URL")!;
  const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data, error } = await userClient.auth.getUser();
  if (error || !data.user) return new Response("Not signed in", { status: 401 });

  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // Remove uploaded media first (storage objects don't cascade)
  const { data: files } = await admin.storage.from("media").list(data.user.id, { limit: 1000 });
  if (files?.length) await admin.storage.from("media").remove(files.map((f) => `${data.user.id}/${f.name}`));

  const { error: delErr } = await admin.auth.admin.deleteUser(data.user.id);
  if (delErr) return new Response(delErr.message, { status: 500 });

  // TODO: revoke Sign in with Apple token via Apple's REST API once the Apple key is configured.
  return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
});
