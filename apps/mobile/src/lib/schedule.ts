/**
 * Schedule: weekly recurring slots → generated sessions (class_logs rows with
 * status). Same rules as data.ts: screens import hooks, never supabase.
 * Optimistic updates patch every cached ["class_logs", …] query so Home,
 * Money and the Week tab all move together.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";

import { useAuth } from "./auth";
import { newId, type Apparatus, type ClassLog, type SessionStatus, type Studio } from "./data";
import { onSessionChanged } from "./device-calendar";
import { supabase } from "./supabase";

// ---- Types ----
export type Slot = {
  id: string;
  owner_id: string;
  studio_id: string;
  weekday: number; // 0 = Sunday (JS getDay)
  start_time: string; // "18:00:00"
  length_min: number;
  apparatus: Apparatus;
  title: string | null;
  default_class_id: string | null;
  pay_cents: number | null;
  starts_on: string; // YYYY-MM-DD
  ends_on: string | null;
  calendar_event_id: string | null;
};

export type Session = ClassLog;

export type CalendarFeed = { owner_id: string; token: string; created_at: string };

export const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export const WEEKDAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
/** Monday-first order for week strips. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

export const CANCEL_REASONS = ["Studio cancelled", "I cancelled", "Holiday", "Sick"] as const;

/** How far ahead sessions are generated when the app opens. */
export const GENERATE_DAYS = 42;

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

// ---- Date helpers (local time; sessions are stored as UTC instants) ----
const pad = (n: number) => String(n).padStart(2, "0");

/** Local YYYY-MM-DD for a Date. */
export function dateKey(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDateKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Monday 00:00 of the week containing d. */
export function startOfWeek(d: Date) {
  const s = startOfDay(d);
  const diff = (s.getDay() + 6) % 7;
  return addDays(s, -diff);
}

/** "18:00" from "18:00:00" or a Date. */
export function hhmm(t: string | Date) {
  if (t instanceof Date) return `${pad(t.getHours())}:${pad(t.getMinutes())}`;
  return t.slice(0, 5);
}

/** "6pm" / "7:30am" for nudges. */
export function friendlyTime(d: Date) {
  const h = d.getHours();
  const m = d.getMinutes();
  const suffix = h < 12 ? "am" : "pm";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return m ? `${hh}:${pad(m)}${suffix}` : `${hh}${suffix}`;
}

export function sessionDate(s: Session) {
  return new Date(s.scheduled_at ?? s.taught_at);
}

/** Combine a local date with "HH:MM" into an ISO instant. */
export function combineLocal(dateKeyStr: string, time: string) {
  const d = parseDateKey(dateKeyStr);
  const [h, m] = time.split(":").map(Number);
  d.setHours(h, m || 0, 0, 0);
  return d.toISOString();
}

export function statusLabel(s: SessionStatus) {
  return s === "planned" ? "Planned" : s === "taught" ? "Taught ✓" : s === "cancelled" ? "Cancelled" : "Covered";
}

export function sessionTitle(s: Pick<Session, "title">, cls?: { title: string } | null, fallback = "Class") {
  return s.title || cls?.title || fallback;
}

// ---- Money summaries (shared by Home and Money) ----
export type MoneySummary = {
  expected: number; // planned + taught pay + fees
  taught: number; // taught pay + fees (confirmed)
  owed: number; // confirmed, not yet paid
  cancelled: number;
  cancelledFees: number;
  plannedCount: number;
  taughtCount: number;
  /** owed (confirmed, unpaid) per studio */
  owedByStudio: Map<string, number>;
  expectedByStudio: Map<string, number>;
};

export function summariseMoney(rows: Session[] | undefined): MoneySummary {
  const m: MoneySummary = { expected: 0, taught: 0, owed: 0, cancelled: 0, cancelledFees: 0, plannedCount: 0, taughtCount: 0, owedByStudio: new Map(), expectedByStudio: new Map() };
  for (const r of rows ?? []) {
    const fee = r.cancellation_fee_cents ?? 0;
    if (r.status === "planned") {
      m.expected += r.pay_cents;
      m.plannedCount += 1;
      m.expectedByStudio.set(r.studio_id, (m.expectedByStudio.get(r.studio_id) ?? 0) + r.pay_cents);
    } else if (r.status === "taught") {
      m.expected += r.pay_cents;
      m.taught += r.pay_cents;
      m.taughtCount += 1;
      m.expectedByStudio.set(r.studio_id, (m.expectedByStudio.get(r.studio_id) ?? 0) + r.pay_cents);
      if (!r.paid_at) {
        m.owed += r.pay_cents;
        m.owedByStudio.set(r.studio_id, (m.owedByStudio.get(r.studio_id) ?? 0) + r.pay_cents);
      }
    } else if (r.status === "cancelled") {
      m.cancelled += 1;
      if (fee > 0) {
        m.expected += fee;
        m.taught += fee;
        m.cancelledFees += fee;
        if (!r.paid_at) {
          m.owed += fee;
          m.owedByStudio.set(r.studio_id, (m.owedByStudio.get(r.studio_id) ?? 0) + fee);
        }
      }
    }
  }
  return m;
}

// ---- Cache helpers ----
type QC = ReturnType<typeof useQueryClient>;

/** Patch every cached class_logs list (month, year, week ranges…) in place. */
function patchSessionLists(qc: QC, fn: (list: Session[]) => Session[]) {
  const prev = qc.getQueriesData<Session[]>({ queryKey: ["class_logs"] });
  for (const [key, data] of prev) if (Array.isArray(data)) qc.setQueryData(key, fn(data));
  return prev;
}

function restoreLists(qc: QC, prev: [readonly unknown[], Session[] | undefined][] | undefined) {
  for (const [key, data] of prev ?? []) qc.setQueryData(key, data);
}

/** Does this ISO instant fall inside the range encoded in a class_logs query key? */
function inRangeKey(key: readonly unknown[], iso: string) {
  const range = key[1];
  if (range === "all" || range === "sessions") return true;
  if (range && typeof range === "object" && "from" in range && "to" in range) {
    const r = range as { from: string; to: string };
    return iso >= r.from && iso < r.to;
  }
  return true;
}

// ---- Generation ----
export async function generateSessions(ownerId: string, from: Date, to: Date) {
  const { data, error } = await supabase.rpc("generate_sessions", { p_owner: ownerId, p_from: dateKey(from), p_to: dateKey(to) });
  if (error) throw new Error(error.message);
  return (data as number) ?? 0;
}

const generatedFor = new Set<string>();

/**
 * Generate planned sessions for today → +42 days once per app open (per user)
 * and expose `regenerate()` for after slot changes.
 */
export function useEnsureSessions() {
  const qc = useQueryClient();
  const { session } = useAuth();
  const uid = session?.user.id;

  const regenerate = useCallback(
    async (from?: Date) => {
      if (!uid) return 0;
      const start = from ?? new Date();
      try {
        const n = await generateSessions(uid, start, addDays(new Date(), GENERATE_DAYS));
        if (n > 0) qc.invalidateQueries({ queryKey: ["class_logs"] });
        return n;
      } catch {
        return 0; // offline: planned sessions appear once we're back online
      }
    },
    [uid, qc]
  );

  useEffect(() => {
    if (!uid || generatedFor.has(uid)) return;
    generatedFor.add(uid);
    regenerate();
  }, [uid, regenerate]);

  return regenerate;
}

// ---- Slots ----
export function useSlots() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ["slots", session?.user.id],
    enabled: !!session,
    queryFn: async () =>
      must(await supabase.from("schedule_slots").select("*").eq("owner_id", session!.user.id).order("weekday").order("start_time").returns<Slot[]>()),
  });
}

export function useSlot(id: string | undefined) {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useQuery({
    queryKey: ["slot", id],
    enabled: !!id,
    initialData: () => qc.getQueryData<Slot[]>(["slots", session?.user.id])?.find((s) => s.id === id),
    initialDataUpdatedAt: () => qc.getQueryState(["slots", session?.user.id])?.dataUpdatedAt,
    queryFn: async () => must(await supabase.from("schedule_slots").select("*").eq("id", id!).single<Slot>()),
  });
}

export type SlotUpsert = Omit<Slot, "id" | "owner_id" | "calendar_event_id" | "ends_on"> & Partial<Pick<Slot, "id" | "ends_on" | "calendar_event_id">>;

const bySlotOrder = (a: Slot, b: Slot) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time);

/** Create or edit a weekly slot, then generate its sessions. */
export function useUpsertSlot() {
  const qc = useQueryClient();
  const { session } = useAuth();
  const uid = session?.user.id;
  return useMutation({
    mutationFn: async (s: SlotUpsert) => {
      const id = s.id ?? newId();
      const row = must(await supabase.from("schedule_slots").upsert({ ...s, id, owner_id: uid! }).select().single<Slot>());
      // Sessions from the slot's start (or today, whichever is later) to the horizon.
      const from = parseDateKey(row.starts_on);
      await generateSessions(uid!, from, addDays(new Date(), GENERATE_DAYS)).catch(() => 0);
      return row;
    },
    onMutate: async (s) => {
      await qc.cancelQueries({ queryKey: ["slots"] });
      const key = ["slots", uid];
      const prev = qc.getQueryData<Slot[]>(key);
      if (prev) {
        const row: Slot = { id: s.id ?? "pending", owner_id: uid!, ends_on: null, calendar_event_id: null, ...s } as Slot;
        const i = prev.findIndex((x) => x.id === row.id);
        qc.setQueryData(key, (i >= 0 ? prev.map((x) => (x.id === row.id ? { ...x, ...row } : x)) : [...prev, row]).sort(bySlotOrder));
      }
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["slots", uid], ctx.prev);
    },
    onSettled: (row) => {
      qc.invalidateQueries({ queryKey: ["slots"] });
      if (row) qc.invalidateQueries({ queryKey: ["slot", row.id] });
      qc.invalidateQueries({ queryKey: ["class_logs"] });
    },
  });
}

/** End (or un-end with null) a slot. The DB trigger trims future planned sessions. */
export function useEndSlot() {
  const qc = useQueryClient();
  const { session } = useAuth();
  const uid = session?.user.id;
  return useMutation({
    mutationFn: async ({ id, endsOn }: { id: string; endsOn: string | null }) => {
      const row = must(await supabase.from("schedule_slots").update({ ends_on: endsOn }).eq("id", id).select().single<Slot>());
      if (endsOn === null) await generateSessions(uid!, new Date(), addDays(new Date(), GENERATE_DAYS)).catch(() => 0);
      return row;
    },
    onMutate: async ({ id, endsOn }) => {
      await qc.cancelQueries({ queryKey: ["slots"] });
      await qc.cancelQueries({ queryKey: ["class_logs"] });
      const key = ["slots", uid];
      const prevSlots = qc.getQueryData<Slot[]>(key);
      if (prevSlots) qc.setQueryData(key, prevSlots.map((x) => (x.id === id ? { ...x, ends_on: endsOn } : x)));
      const prevOne = qc.getQueryData<Slot>(["slot", id]);
      if (prevOne) qc.setQueryData(["slot", id], { ...prevOne, ends_on: endsOn });
      // Optimistically drop future planned sessions of this slot.
      const prevLists = endsOn
        ? patchSessionLists(qc, (list) => list.filter((l) => !(l.slot_id === id && l.status === "planned" && (l.scheduled_on ?? dateKey(sessionDate(l))) > endsOn)))
        : undefined;
      return { prevSlots, prevOne, prevLists };
    },
    onError: (_e, v, ctx) => {
      if (ctx?.prevSlots) qc.setQueryData(["slots", uid], ctx.prevSlots);
      if (ctx?.prevOne) qc.setQueryData(["slot", v.id], ctx.prevOne);
      restoreLists(qc, ctx?.prevLists);
    },
    onSettled: (_d, _e, v) => {
      qc.invalidateQueries({ queryKey: ["slots"] });
      qc.invalidateQueries({ queryKey: ["slot", v.id] });
      qc.invalidateQueries({ queryKey: ["class_logs"] });
    },
  });
}

// ---- Sessions ----
/** Sessions (any status) whose scheduled time falls in [from, to). */
export function useSessions(range: { from: string; to: string } | undefined) {
  const { session } = useAuth();
  return useQuery({
    queryKey: ["class_logs", range ?? "sessions", session?.user.id, "asc"],
    enabled: !!session && !!range,
    queryFn: async () =>
      must(
        await supabase
          .from("class_logs")
          .select("*")
          .eq("owner_id", session!.user.id)
          .gte("scheduled_at", range!.from)
          .lt("scheduled_at", range!.to)
          .order("scheduled_at", { ascending: true })
          .returns<Session[]>()
      ),
  });
}

/** One session, served from any cached list first. */
export function useSession(id: string | undefined) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: ["session", id],
    enabled: !!id,
    initialData: () => {
      for (const [, data] of qc.getQueriesData<Session[]>({ queryKey: ["class_logs"] })) {
        const hit = Array.isArray(data) ? data.find((s) => s.id === id) : undefined;
        if (hit) return hit;
      }
      return undefined;
    },
    initialDataUpdatedAt: () => Date.now() - 1000 * 60, // treat the list copy as fresh-ish but refetch in the background
    queryFn: async () => must(await supabase.from("class_logs").select("*").eq("id", id!).single<Session>()),
  });
}

/** Generic optimistic patch of one session across every cached list. */
export function useUpdateSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...patch }: Partial<Session> & { id: string }) => {
      const row = must(await supabase.from("class_logs").update(patch).eq("id", id).select().single<Session>());
      onSessionChanged(row);
      return row;
    },
    onMutate: async ({ id, ...patch }) => {
      await qc.cancelQueries({ queryKey: ["class_logs"] });
      const prevLists = patchSessionLists(qc, (list) => list.map((x) => (x.id === id ? { ...x, ...patch } : x)));
      const prevOne = qc.getQueryData<Session>(["session", id]);
      if (prevOne) qc.setQueryData(["session", id], { ...prevOne, ...patch });
      return { prevLists, prevOne };
    },
    onError: (_e, v, ctx) => {
      restoreLists(qc, ctx?.prevLists);
      if (ctx?.prevOne) qc.setQueryData(["session", v.id], ctx.prevOne);
    },
    onSettled: (_d, _e, v) => {
      qc.invalidateQueries({ queryKey: ["class_logs"] });
      qc.invalidateQueries({ queryKey: ["session", v.id] });
    },
  });
}

export type SetStatusVars = {
  id: string;
  status: SessionStatus;
  cancellation_fee_cents?: number;
  cancelled_reason?: string | null;
  headcount?: number | null;
  what_worked?: string | null;
  next_time?: string | null;
  /** when the session was scheduled, used to backdate taught_at for past sessions */
  scheduled_at?: string | null;
};

/** Mark a session taught / cancelled / covered / back to planned. */
export function useSetSessionStatus() {
  const update = useUpdateSession();
  return {
    ...update,
    mutate: (v: SetStatusVars, opts?: Parameters<typeof update.mutate>[1]) => update.mutate(toPatch(v), opts),
    mutateAsync: (v: SetStatusVars, opts?: Parameters<typeof update.mutateAsync>[1]) => update.mutateAsync(toPatch(v), opts),
  };
}

function toPatch(v: SetStatusVars): Partial<Session> & { id: string } {
  const now = new Date();
  const patch: Partial<Session> & { id: string } = { id: v.id, status: v.status };
  if (v.headcount !== undefined) patch.headcount = v.headcount;
  if (v.what_worked !== undefined) patch.what_worked = v.what_worked;
  if (v.next_time !== undefined) patch.next_time = v.next_time;
  if (v.status === "taught") {
    const sched = v.scheduled_at ? new Date(v.scheduled_at) : null;
    patch.taught_at = sched && sched < now ? sched.toISOString() : now.toISOString();
    patch.confirmed_at = now.toISOString();
    patch.cancellation_fee_cents = 0;
    patch.cancelled_reason = null;
  } else if (v.status === "cancelled") {
    patch.cancellation_fee_cents = v.cancellation_fee_cents ?? 0;
    patch.cancelled_reason = v.cancelled_reason ?? null;
    patch.confirmed_at = now.toISOString();
  } else if (v.status === "covered") {
    patch.cancellation_fee_cents = 0;
    patch.cancelled_reason = null;
    patch.confirmed_at = now.toISOString();
  } else {
    patch.confirmed_at = null;
    patch.cancellation_fee_cents = 0;
    patch.cancelled_reason = null;
  }
  return patch;
}

export type OneOffVars = {
  studio: Studio;
  /** ISO instant */
  scheduled_at: string;
  length_min: number;
  title?: string | null;
  class_id?: string | null;
  pay_cents?: number;
  status?: SessionStatus;
  id?: string;
};

/** A one-off session (a cover, an extra class). Pay defaults to the studio rate. */
export function useAddOneOffSession() {
  const qc = useQueryClient();
  const { session } = useAuth();
  const uid = session?.user.id;
  return useMutation({
    mutationFn: async (v: OneOffVars) => {
      const row = toSessionRow(v, uid!);
      const saved = must(await supabase.from("class_logs").insert({ ...row, owner_id: uid! }).select().single<Session>());
      onSessionChanged(saved);
      return saved;
    },
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: ["class_logs"] });
      const row = toSessionRow(v, uid!);
      const prevLists = qc.getQueriesData<Session[]>({ queryKey: ["class_logs"] });
      for (const [key, data] of prevLists) {
        if (!Array.isArray(data) || !inRangeKey(key, row.scheduled_at!)) continue;
        if (data.some((x) => x.id === row.id)) continue;
        qc.setQueryData(key, [...data, row].sort((a, b) => sessionDate(a).getTime() - sessionDate(b).getTime()));
      }
      return { prevLists, id: row.id };
    },
    onError: (_e, _v, ctx) => restoreLists(qc, ctx?.prevLists),
    onSettled: () => qc.invalidateQueries({ queryKey: ["class_logs"] }),
  });
}

function toSessionRow(v: OneOffVars, uid: string): Session & { owner_id?: string } {
  const status = v.status ?? "planned";
  const confirmed = status === "planned" ? null : new Date().toISOString();
  return {
    id: v.id ?? newId(),
    class_id: v.class_id ?? null,
    studio_id: v.studio.id,
    taught_at: v.scheduled_at,
    scheduled_at: v.scheduled_at,
    scheduled_on: dateKey(new Date(v.scheduled_at)),
    length_min: v.length_min,
    headcount: null,
    pay_cents: v.pay_cents ?? v.studio.pay_rate_cents,
    currency: v.studio.currency,
    what_worked: null,
    next_time: null,
    invoice_id: null,
    paid_at: null,
    status,
    slot_id: null,
    title: v.title ?? null,
    cancellation_fee_cents: 0,
    cancelled_reason: null,
    calendar_event_id: null,
    confirmed_at: confirmed,
    owner_id: uid,
  };
}

/** Delete a one-off / planned session (not used for taught ones — those are money). */
export function useDeleteSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => must(await supabase.from("class_logs").delete().eq("id", id).select()),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ["class_logs"] });
      const prevLists = patchSessionLists(qc, (list) => list.filter((x) => x.id !== id));
      return { prevLists };
    },
    onError: (_e, _v, ctx) => restoreLists(qc, ctx?.prevLists),
    onSettled: () => qc.invalidateQueries({ queryKey: ["class_logs"] }),
  });
}

// ---- Calendar feed (webcal subscription) ----
export const FEED_BASE = "https://springbook.vercel.app/api/calendar";

export function useCalendarFeed() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ["calendar_feed", session?.user.id],
    enabled: !!session,
    queryFn: async () => {
      const { data, error } = await supabase.from("calendar_feeds").select("*").eq("owner_id", session!.user.id).maybeSingle<CalendarFeed>();
      if (error) throw new Error(error.message);
      return data ?? null;
    },
  });
}

/** Create the user's feed row if missing (token is generated server-side). */
export function useEnsureCalendarFeed() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async () => {
      const uid = session!.user.id;
      const existing = await supabase.from("calendar_feeds").select("*").eq("owner_id", uid).maybeSingle<CalendarFeed>();
      if (existing.error) throw new Error(existing.error.message);
      if (existing.data) return existing.data;
      return must(await supabase.from("calendar_feeds").insert({ owner_id: uid }).select().single<CalendarFeed>());
    },
    onSuccess: (feed) => qc.setQueryData(["calendar_feed", session?.user.id], feed),
  });
}

export function feedUrl(token: string) {
  return `${FEED_BASE}/${token}`;
}
