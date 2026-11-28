"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { getAdminSupabase } from "@/lib/supabase/admin";

const uuid = z.string().uuid();

/** Common prelude: verify caller is admin, get the service client. Redirects with a notice on failure. */
async function prelude() {
  let caller;
  try {
    caller = await requireAdmin();
  } catch {
    redirect("/login?next=/admin");
  }
  const admin = getAdminSupabase();
  if (!admin) fail("SUPABASE_SECRET_KEY is not set, so admin actions are unavailable.");
  return { caller, admin };
}

function fail(message: string): never {
  redirect(`/admin?notice=${encodeURIComponent(message)}`);
}

function done(message?: string): never {
  revalidatePath("/admin");
  redirect(message ? `/admin?notice=${encodeURIComponent(message)}` : "/admin");
}

function str(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim() : "";
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export async function grantAccess(formData: FormData) {
  const { admin } = await prelude();
  const id = uuid.safeParse(str(formData, "user_id"));
  if (!id.success) fail("Invalid user.");
  const duration = str(formData, "duration");
  let expires: string | null = null;
  if (duration !== "forever") {
    const days = Number(duration);
    if (![30, 90, 365].includes(days)) fail("Invalid duration.");
    expires = new Date(Date.now() + days * 86_400_000).toISOString();
  }
  const { error } = await admin
    .from("profiles")
    .update({ entitlement_source: "admin", entitlement_expires_at: expires })
    .eq("id", id.data);
  if (error) fail(`Grant failed: ${error.message}`);
  done();
}

export async function revokeAccess(formData: FormData) {
  const { admin } = await prelude();
  const id = uuid.safeParse(str(formData, "user_id"));
  if (!id.success) fail("Invalid user.");
  const { error } = await admin
    .from("profiles")
    .update({ entitlement_source: "none", entitlement_expires_at: null })
    .eq("id", id.data);
  if (error) fail(`Revoke failed: ${error.message}`);
  done();
}

export async function setSuspended(formData: FormData) {
  const { admin, caller } = await prelude();
  const id = uuid.safeParse(str(formData, "user_id"));
  if (!id.success) fail("Invalid user.");
  const suspend = str(formData, "suspend") === "1";
  if (suspend && id.data === caller.id) fail("You can't suspend your own account.");

  const { error: authError } = await admin.auth.admin.updateUserById(id.data, {
    ban_duration: suspend ? "876000h" : "none",
  });
  if (authError) fail(`Suspend failed: ${authError.message}`);

  const { error } = await admin
    .from("profiles")
    .update({ status: suspend ? "suspended" : "active" })
    .eq("id", id.data);
  if (error) fail(`Suspend failed: ${error.message}`);
  done();
}

export async function setAdminRole(formData: FormData) {
  const { admin, caller } = await prelude();
  const id = uuid.safeParse(str(formData, "user_id"));
  if (!id.success) fail("Invalid user.");
  const makeAdmin = str(formData, "admin") === "1";
  if (!makeAdmin && id.data === caller.id) fail("You can't remove your own admin role.");

  const { error } = await admin
    .from("user_roles")
    .upsert({ user_id: id.data, role: makeAdmin ? "admin" : "instructor" }, { onConflict: "user_id" });
  if (error) fail(`Role change failed: ${error.message}`);
  done(makeAdmin ? "Admin role granted. It takes effect on their next sign-in." : "Admin role removed. It takes effect on their next sign-in.");
}

// ---------------------------------------------------------------------------
// Access codes
// ---------------------------------------------------------------------------

const newCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{4,32}$/, "Code must be 4–32 letters, numbers or dashes."),
  label: z.string().trim().max(120).optional(),
  grants_days: z.number().int().min(1).max(3650).nullable(),
  max_redemptions: z.number().int().min(1).max(100000).nullable(),
  expires_at: z.string().nullable(),
});

function generateCode(length = 8): string {
  // No 0/O/1/I to keep codes easy to read aloud.
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

function optionalInt(value: string): number | null {
  if (!value) return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
}

export async function createAccessCode(formData: FormData) {
  const { admin, caller } = await prelude();

  const rawCode = str(formData, "code") || generateCode();
  const rawExpires = str(formData, "expires_at");
  let expires_at: string | null = null;
  if (rawExpires) {
    // Date-only input; treat as end of that day in UTC.
    const d = new Date(`${rawExpires}T23:59:59Z`);
    if (Number.isNaN(d.getTime())) fail("Invalid expiry date.");
    expires_at = d.toISOString();
  }

  const parsed = newCodeSchema.safeParse({
    code: rawCode,
    label: str(formData, "label") || undefined,
    grants_days: optionalInt(str(formData, "grants_days")),
    max_redemptions: optionalInt(str(formData, "max_redemptions")),
    expires_at,
  });
  if (!parsed.success) fail(parsed.error.issues[0]?.message ?? "Invalid code details.");

  const { error } = await admin.from("access_codes").insert({
    code: parsed.data.code,
    label: parsed.data.label ?? null,
    grants_days: parsed.data.grants_days,
    max_redemptions: parsed.data.max_redemptions,
    expires_at: parsed.data.expires_at,
    active: true,
    created_by: caller.id,
  });
  if (error) {
    if (error.code === "23505") fail(`The code ${parsed.data.code} already exists.`);
    fail(`Couldn't create code: ${error.message}`);
  }
  done(`Code ${parsed.data.code} created.`);
}

export async function toggleAccessCode(formData: FormData) {
  const { admin } = await prelude();
  const id = uuid.safeParse(str(formData, "code_id"));
  if (!id.success) fail("Invalid code.");
  const active = str(formData, "active") === "1";
  const { error } = await admin.from("access_codes").update({ active }).eq("id", id.data);
  if (error) fail(`Update failed: ${error.message}`);
  done();
}
