import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase/server";
import { formatDate, formatDateTime } from "@/lib/format";
import {
  createAccessCode,
  grantAccess,
  revokeAccess,
  setAdminRole,
  setSuspended,
  toggleAccessCode,
} from "./actions";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <section className="mx-auto w-full max-w-[1100px] px-5 pb-28 pt-16 sm:px-8 sm:pt-20">
      <p className="eyebrow eyebrow-brass">Admin</p>
      <h1 className="font-display mt-4 text-[2.5rem] sm:text-[3rem]">Spring Notes</h1>
      <Suspense fallback={<p className="mt-10 text-sm text-ink-muted">Loading…</p>}>
        <AdminBody searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

type WaitlistRow = { id: string; email: string; source: string | null; created_at: string };
type ProfileRow = {
  id: string;
  email: string | null;
  full_name: string | null;
  status: "active" | "suspended";
  entitlement_source: "none" | "trial" | "store" | "stripe" | "code" | "admin";
  entitlement_expires_at: string | null;
  created_at: string;
};
type RoleRow = { user_id: string; role: "admin" | "instructor" };
type CodeRow = {
  id: string;
  code: string;
  label: string | null;
  grants_days: number | null;
  max_redemptions: number | null;
  redemptions: number;
  expires_at: string | null;
  active: boolean;
  created_at: string;
};

async function AdminBody({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const [user, params] = await Promise.all([getSessionUser(), searchParams]);
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") redirect("/account");

  const supabase = await getServerSupabase();
  if (!supabase) redirect("/login");

  const [waitlistRes, profilesRes, rolesRes, codesRes] = await Promise.all([
    supabase
      .from("waitlist")
      .select("id, email, source, created_at")
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("profiles")
      .select("id, email, full_name, status, entitlement_source, entitlement_expires_at, created_at")
      .order("created_at", { ascending: false })
      .limit(500),
    supabase.from("user_roles").select("user_id, role"),
    supabase
      .from("access_codes")
      .select("id, code, label, grants_days, max_redemptions, redemptions, expires_at, active, created_at")
      .order("created_at", { ascending: false }),
  ]);

  const waitlist = (waitlistRes.data ?? []) as WaitlistRow[];
  const profiles = (profilesRes.data ?? []) as ProfileRow[];
  const roles = new Map(((rolesRes.data ?? []) as RoleRow[]).map((r) => [r.user_id, r.role]));
  const codes = (codesRes.data ?? []) as CodeRow[];
  const loadErrors = [waitlistRes, profilesRes, rolesRes, codesRes]
    .map((r) => r.error?.message)
    .filter(Boolean) as string[];

  const notice = typeof params.notice === "string" ? params.notice : null;
  const canWrite = Boolean(process.env.SUPABASE_SECRET_KEY);

  return (
    <>
      {notice && (
        <p role="status" className="mt-8 rounded-[4px] border border-rule bg-paper2 px-4 py-3 text-sm">
          {notice}
        </p>
      )}
      {loadErrors.length > 0 && (
        <p role="alert" className="mt-8 rounded-[4px] border border-danger/40 bg-paper2 px-4 py-3 text-sm text-danger">
          Some data couldn&apos;t load: {loadErrors.join("; ")}
        </p>
      )}
      {!canWrite && (
        <p className="mt-8 rounded-[4px] border border-rule bg-paper2 px-4 py-3 text-sm text-ink-soft">
          Read-only: <code>SUPABASE_SECRET_KEY</code> is not set, so actions are disabled.
        </p>
      )}

      {/* ---------------- Waitlist ---------------- */}
      <Section title="Waitlist" count={waitlist.length}>
        {waitlist.length === 0 ? (
          <Empty>No one on the waitlist yet.</Empty>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Email</th>
                <th>Source</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {waitlist.map((w) => (
                <tr key={w.id}>
                  <td>{w.email}</td>
                  <td className="text-ink-soft">{w.source ?? "—"}</td>
                  <td className="text-ink-soft">{formatDateTime(w.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>

      {/* ---------------- Users ---------------- */}
      <Section title="Users" count={profiles.length}>
        {profiles.length === 0 ? (
          <Empty>No users yet.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Access</th>
                  <th>Expires</th>
                  <th>Joined</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {profiles.map((p) => {
                  const role = roles.get(p.id) ?? "instructor";
                  const isSelf = p.id === user.id;
                  const suspended = p.status === "suspended";
                  const hasAccess = p.entitlement_source !== "none";
                  return (
                    <tr key={p.id} className={suspended ? "opacity-60" : undefined}>
                      <td>
                        {p.email ?? "—"}
                        {isSelf && <span className="ml-2 eyebrow">you</span>}
                      </td>
                      <td className="text-ink-soft">{p.full_name ?? "—"}</td>
                      <td>{role}</td>
                      <td className={suspended ? "text-danger" : undefined}>{p.status}</td>
                      <td>{p.entitlement_source}</td>
                      <td className="text-ink-soft">{formatDate(p.entitlement_expires_at)}</td>
                      <td className="text-ink-soft">{formatDate(p.created_at)}</td>
                      <td>
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {hasAccess ? (
                            <form action={revokeAccess}>
                              <input type="hidden" name="user_id" value={p.id} />
                              <button type="submit" disabled={!canWrite} className="btn btn-outline btn-xs">
                                Revoke
                              </button>
                            </form>
                          ) : (
                            <form action={grantAccess} className="flex items-center gap-1.5">
                              <input type="hidden" name="user_id" value={p.id} />
                              <select name="duration" defaultValue="forever" className="input input-xs" aria-label="Duration">
                                <option value="30">30 days</option>
                                <option value="90">90 days</option>
                                <option value="365">365 days</option>
                                <option value="forever">Forever</option>
                              </select>
                              <button type="submit" disabled={!canWrite} className="btn btn-primary btn-xs">
                                Grant
                              </button>
                            </form>
                          )}
                          <form action={setSuspended}>
                            <input type="hidden" name="user_id" value={p.id} />
                            <input type="hidden" name="suspend" value={suspended ? "0" : "1"} />
                            <button
                              type="submit"
                              disabled={!canWrite || (isSelf && !suspended)}
                              className="btn btn-outline btn-xs"
                            >
                              {suspended ? "Unsuspend" : "Suspend"}
                            </button>
                          </form>
                          <form action={setAdminRole}>
                            <input type="hidden" name="user_id" value={p.id} />
                            <input type="hidden" name="admin" value={role === "admin" ? "0" : "1"} />
                            <button
                              type="submit"
                              disabled={!canWrite || (isSelf && role === "admin")}
                              className="btn btn-outline btn-xs"
                            >
                              {role === "admin" ? "Remove admin" : "Make admin"}
                            </button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {/* ---------------- Access codes ---------------- */}
      <Section title="Access codes" count={codes.length}>
        {codes.length === 0 ? (
          <Empty>No access codes yet.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Label</th>
                  <th>Grants</th>
                  <th>Redeemed</th>
                  <th>Expires</th>
                  <th>Active</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {codes.map((c) => (
                  <tr key={c.id} className={c.active ? undefined : "opacity-60"}>
                    <td className="font-numeral tracking-wide">{c.code}</td>
                    <td className="text-ink-soft">{c.label ?? "—"}</td>
                    <td>{c.grants_days == null ? "lifetime" : `${c.grants_days} days`}</td>
                    <td>
                      {c.redemptions}
                      <span className="text-ink-muted">/{c.max_redemptions ?? "∞"}</span>
                    </td>
                    <td className="text-ink-soft">{formatDate(c.expires_at)}</td>
                    <td>{c.active ? "yes" : "no"}</td>
                    <td>
                      <form action={toggleAccessCode} className="flex justify-end">
                        <input type="hidden" name="code_id" value={c.id} />
                        <input type="hidden" name="active" value={c.active ? "0" : "1"} />
                        <button type="submit" disabled={!canWrite} className="btn btn-outline btn-xs">
                          {c.active ? "Deactivate" : "Activate"}
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <form action={createAccessCode} className="mt-8 rounded-[4px] border border-rule bg-paper2 p-5">
          <p className="eyebrow">New code</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Field label="Code" hint="Blank = auto">
              <input name="code" className="input input-sm uppercase" placeholder="AUTO" maxLength={32} />
            </Field>
            <Field label="Label">
              <input name="label" className="input input-sm" placeholder="Dublin beta Jan 2027" maxLength={120} />
            </Field>
            <Field label="Grants (days)" hint="Blank = lifetime">
              <input name="grants_days" type="number" min={1} max={3650} className="input input-sm" placeholder="∞" />
            </Field>
            <Field label="Max redemptions" hint="Blank = unlimited">
              <input name="max_redemptions" type="number" min={1} className="input input-sm" placeholder="∞" />
            </Field>
            <Field label="Expires" hint="Optional">
              <input name="expires_at" type="date" className="input input-sm" />
            </Field>
          </div>
          <button type="submit" disabled={!canWrite} className="btn btn-primary btn-sm mt-5">
            Create code
          </button>
        </form>
      </Section>
    </>
  );
}

function Section({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <div className="rule mt-14 pt-8">
      <h2 className="font-heading text-[1.75rem]">
        {title} <span className="font-numeral text-ink-muted">· {count}</span>
      </h2>
      <div className="mt-6">{children}</div>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-ink-muted">{children}</p>;
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="eyebrow block">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-xs text-ink-muted">{hint}</span>}
    </label>
  );
}
