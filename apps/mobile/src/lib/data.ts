/**
 * Data access layer. Screens only ever import hooks from here, so the storage
 * engine (Supabase direct today, PowerSync later) can change in one place.
 */
import { useMutation, useQuery, useQueryClient, type UseMutationResult } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";

import { useAuth } from "./auth";
import { supabase } from "./supabase";

// ---- Types (kept narrow; full generated types come from `npm run db:types`) ----
export type Apparatus = "mat" | "reformer";
export type Level = "beginner" | "intermediate" | "advanced";
export type SpringSetting = Partial<Record<"very_light" | "light" | "medium" | "heavy", number>>;

export type Studio = {
  id: string;
  name: string;
  pay_rate_cents: number;
  currency: string;
  reformer_brand: "balanced_body" | "merrithew" | "generic";
  archived: boolean;
};

export type Exercise = {
  id: string;
  owner_id: string | null;
  name: string;
  apparatus: Apparatus;
  level: Level;
  movement_pattern: string | null;
  default_duration_sec: number;
  springs: SpringSetting | null;
  bar: string | null;
  headrest: string | null;
  straps: string | null;
  setup: string | null;
  why: string | null;
  cues: string[];
  progressions: string | null;
  regressions: string | null;
  source_id: string | null;
  media_paths: string[];
};

export type ClassPlan = {
  id: string;
  title: string;
  apparatus: Apparatus;
  level: Level;
  length_min: number;
  studio_id: string | null;
  notes: string | null;
  updated_at: string;
};

export type ClassItem = {
  id: string;
  class_id: string;
  exercise_id: string | null;
  block: "warm_up" | "centre" | "standing" | "finish" | "custom";
  position: number;
  name: string;
  duration_sec: number;
  springs: SpringSetting | null;
  bar: string | null;
  headrest: string | null;
  straps: string | null;
  cues: string[];
  note: string | null;
};

export type SessionStatus = "planned" | "taught" | "cancelled" | "covered";

/**
 * A session: planned (from the schedule), taught (money owed), cancelled
 * (optional fee) or covered (someone else taught it; no pay). Historic
 * "class logs" are taught sessions.
 */
export type ClassLog = {
  id: string;
  class_id: string | null;
  studio_id: string;
  taught_at: string;
  length_min: number;
  headcount: number | null;
  pay_cents: number;
  currency: string;
  what_worked: string | null;
  next_time: string | null;
  invoice_id: string | null;
  paid_at: string | null;
  status: SessionStatus;
  slot_id: string | null;
  scheduled_at: string | null;
  scheduled_on: string | null;
  title: string | null;
  cancellation_fee_cents: number;
  cancelled_reason: string | null;
  calendar_event_id: string | null;
  confirmed_at: string | null;
};

/** What a session is worth to the instructor given its status (mirrors session_value_cents in SQL). */
export function sessionValue(l: Pick<ClassLog, "status" | "pay_cents" | "cancellation_fee_cents">) {
  switch (l.status) {
    case "taught":
    case "planned":
      return l.pay_cents;
    case "cancelled":
      return l.cancellation_fee_cents ?? 0;
    default:
      return 0;
  }
}

/** Confirmed money: taught pay plus any cancellation fees. Planned sessions are not yet earned. */
export function isBillable(l: Pick<ClassLog, "status" | "cancellation_fee_cents">) {
  return l.status === "taught" || (l.status === "cancelled" && (l.cancellation_fee_cents ?? 0) > 0);
}

export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  trading_name: string | null;
  address: string | null;
  iban: string | null;
  bic: string | null;
  vat_registered: boolean;
  vat_number: string | null;
  invoice_prefix: string;
  next_invoice_number: number;
  entitlement_source: string;
  entitlement_expires_at: string | null;
};

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

/** Client-side UUID so optimistic rows have a stable id before the server replies. */
export function newId() {
  return Crypto.randomUUID();
}

/**
 * Wrap a mutation whose variables need an `id`: callers may omit it and one is
 * generated up front, so onMutate and mutationFn see the same id.
 */
function withId<TData, TError, TVars extends { id: string }, TCtx>(m: UseMutationResult<TData, TError, TVars, TCtx>) {
  type Loose = Omit<TVars, "id"> & { id?: string };
  const fill = (v: Loose) => ({ ...v, id: v.id ?? newId() }) as TVars;
  return {
    ...m,
    mutate: (v: Loose, opts?: Parameters<typeof m.mutate>[1]) => m.mutate(fill(v), opts),
    mutateAsync: (v: Loose, opts?: Parameters<typeof m.mutateAsync>[1]) => m.mutateAsync(fill(v), opts),
  };
}

// ---- Profile ----
export function useProfile() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ["profile", session?.user.id],
    enabled: !!session,
    queryFn: async () => must(await supabase.from("profiles").select("*").eq("id", session!.user.id).single<Profile>()),
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async (patch: Partial<Profile>) =>
      must(await supabase.from("profiles").update(patch).eq("id", session!.user.id).select().single<Profile>()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile"] }),
  });
}

// ---- Studios ----
export function useStudios() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ["studios", session?.user.id],
    enabled: !!session,
    queryFn: async () =>
      must(await supabase.from("studios").select("*").eq("owner_id", session!.user.id).eq("archived", false).order("name").returns<Studio[]>()),
  });
}

export function useUpsertStudio() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async (s: Partial<Studio> & { name: string }) =>
      must(await supabase.from("studios").upsert({ ...s, owner_id: session!.user.id }).select().single<Studio>()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["studios"] }),
  });
}

// ---- Library ----
export function useExercises(apparatus?: Apparatus) {
  const { session } = useAuth();
  return useQuery({
    queryKey: ["exercises", apparatus ?? "all", session?.user.id],
    enabled: !!session,
    queryFn: async () => {
      // starter library (owner_id null) + my own rows
      let q = supabase.from("exercises").select("*").or(`owner_id.is.null,owner_id.eq.${session!.user.id}`).eq("archived", false).order("name");
      if (apparatus) q = q.eq("apparatus", apparatus);
      return must(await q.returns<Exercise[]>());
    },
  });
}

/** One exercise. Served from any cached list first, then fetched. */
export function useExercise(id: string | undefined) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: ["exercise", id],
    enabled: !!id,
    initialData: () => {
      for (const q of qc.getQueriesData<Exercise[]>({ queryKey: ["exercises"] })) {
        const hit = q[1]?.find((e) => e.id === id);
        if (hit) return hit;
      }
      return undefined;
    },
    initialDataUpdatedAt: () => qc.getQueryState(["exercises", "all"])?.dataUpdatedAt,
    queryFn: async () => must(await supabase.from("exercises").select("*").eq("id", id!).single<Exercise>()),
  });
}

/** Patch every cached exercise list (all apparatus variants) in place. */
function patchExerciseLists(qc: ReturnType<typeof useQueryClient>, fn: (list: Exercise[]) => Exercise[]) {
  for (const [key, data] of qc.getQueriesData<Exercise[]>({ queryKey: ["exercises"] })) {
    if (data) qc.setQueryData(key, fn(data));
  }
}

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

export type ExerciseUpsert = Partial<Exercise> & { name: string; apparatus: Apparatus };

/**
 * Create or update one of my exercises. Inserts get a client-side id so the
 * optimistic row is stable; starter rows (owner_id null) are never written —
 * use useCopyExercise for those.
 */
export function useUpsertExercise() {
  const qc = useQueryClient();
  const { session } = useAuth();
  const m = useMutation({
    mutationFn: async (e: ExerciseUpsert & { id: string }) =>
      must(await supabase.from("exercises").upsert({ ...e, owner_id: session!.user.id }).select().single<Exercise>()),
    onMutate: async (e) => {
      await qc.cancelQueries({ queryKey: ["exercises"] });
      const prev = qc.getQueriesData<Exercise[]>({ queryKey: ["exercises"] });
      const prevOne = qc.getQueryData<Exercise>(["exercise", e.id]);
      const row: Exercise = {
        owner_id: session!.user.id,
        source_id: null,
        level: "beginner",
        movement_pattern: null,
        default_duration_sec: 120,
        springs: null,
        bar: null,
        headrest: null,
        straps: null,
        setup: null,
        why: null,
        cues: [],
        progressions: null,
        regressions: null,
        media_paths: [],
        ...(prevOne ?? {}),
        ...e,
      };
      patchExerciseLists(qc, (list) => {
        const i = list.findIndex((x) => x.id === e.id);
        const next = i >= 0 ? list.map((x) => (x.id === e.id ? { ...x, ...row } : x)) : [...list, row];
        return next.sort(byName);
      });
      qc.setQueryData(["exercise", e.id], row);
      return { prev, prevOne };
    },
    onError: (_e, v, ctx) => {
      for (const [key, data] of ctx?.prev ?? []) qc.setQueryData(key, data);
      qc.setQueryData(["exercise", v.id], ctx?.prevOne);
    },
    onSettled: (_d, _e, v) => {
      qc.invalidateQueries({ queryKey: ["exercises"] });
      qc.invalidateQueries({ queryKey: ["exercise", v.id] });
    },
  });
  return withId(m);
}

/** Make my own editable copy of a starter (or any) exercise. */
export function useCopyExercise() {
  const upsert = useUpsertExercise();
  return {
    ...upsert,
    mutateAsync: (src: Exercise) => {
      const { id: _id, owner_id: _o, ...rest } = src;
      return upsert.mutateAsync({ ...rest, source_id: src.id, media_paths: [] });
    },
  };
}

export function useDeleteExercise() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => must(await supabase.from("exercises").update({ archived: true }).eq("id", id).select()),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ["exercises"] });
      const prev = qc.getQueriesData<Exercise[]>({ queryKey: ["exercises"] });
      patchExerciseLists(qc, (list) => list.filter((x) => x.id !== id));
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      for (const [key, data] of ctx?.prev ?? []) qc.setQueryData(key, data);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["exercises"] }),
  });
}

/** Un-archive (undo for useDeleteExercise). */
export function useRestoreExercise() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (e: Exercise) => must(await supabase.from("exercises").update({ archived: false }).eq("id", e.id).select()),
    onMutate: async (e) => {
      patchExerciseLists(qc, (list) => (list.some((x) => x.id === e.id) ? list : [...list, e].sort(byName)));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["exercises"] }),
  });
}

// ---- Media (Supabase Storage bucket `media`) ----
const MEDIA_BUCKET = "media";

/** Upload a local image to `${userId}/${exerciseId}/${uuid}.jpg` and return its storage path. */
export async function uploadExercisePhoto(userId: string, exerciseId: string, localUri: string): Promise<string> {
  const res = await fetch(localUri);
  const buf = await res.arrayBuffer();
  const path = `${userId}/${exerciseId}/${newId()}.jpg`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, buf, { contentType: "image/jpeg", upsert: false });
  if (error) throw new Error(error.message);
  return path;
}

export async function removeExercisePhoto(path: string) {
  const { error } = await supabase.storage.from(MEDIA_BUCKET).remove([path]);
  if (error) throw new Error(error.message);
}

/** Signed URL for a storage path, cached for ~55 minutes (URLs last 1 h). */
export function useSignedUrl(path: string | undefined) {
  return useQuery({
    queryKey: ["signed_url", path],
    enabled: !!path,
    staleTime: 1000 * 60 * 55,
    gcTime: 1000 * 60 * 60,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(path!, 3600);
      if (error) throw new Error(error.message);
      return data.signedUrl;
    },
  });
}

// ---- Classes ----
export function useClasses() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ["classes", session?.user.id],
    enabled: !!session,
    queryFn: async () =>
      must(await supabase.from("classes").select("*").eq("owner_id", session!.user.id).order("updated_at", { ascending: false }).returns<ClassPlan[]>()),
  });
}

export function useClass(id: string | undefined) {
  return useQuery({
    queryKey: ["classes", id],
    enabled: !!id,
    queryFn: async () => must(await supabase.from("classes").select("*").eq("id", id!).single<ClassPlan>()),
  });
}

async function fetchClassItemsRaw(classId: string) {
  return must(await supabase.from("class_items").select("*").eq("class_id", classId).order("position").returns<ClassItem[]>());
}

export function useClassItems(classId: string | undefined) {
  return useQuery({
    queryKey: ["class_items", classId],
    enabled: !!classId,
    queryFn: () => fetchClassItemsRaw(classId!),
  });
}

/** Imperative read of a class's items (cache first), for duplicate/delete from the list. */
export function useFetchClassItems() {
  const qc = useQueryClient();
  return (classId: string) => qc.fetchQuery({ queryKey: ["class_items", classId], queryFn: () => fetchClassItemsRaw(classId), staleTime: 1000 * 30 });
}

/** Patch the user's class list (key ["classes", userId]) in place. */
function patchClassList(qc: ReturnType<typeof useQueryClient>, userId: string | undefined, fn: (list: ClassPlan[]) => ClassPlan[]) {
  const key = ["classes", userId];
  const prev = qc.getQueryData<ClassPlan[]>(key);
  if (prev) qc.setQueryData(key, fn(prev));
  return prev;
}

const byUpdated = (a: ClassPlan, b: ClassPlan) => b.updated_at.localeCompare(a.updated_at);

export type ClassCreate = Pick<ClassPlan, "title" | "apparatus" | "level" | "length_min"> & { studio_id?: string | null; notes?: string | null };

export function useCreateClass() {
  const qc = useQueryClient();
  const { session } = useAuth();
  const m = useMutation({
    mutationFn: async (c: ClassCreate & { id: string }) =>
      must(await supabase.from("classes").insert({ ...c, owner_id: session!.user.id }).select().single<ClassPlan>()),
    onMutate: async (c) => {
      await qc.cancelQueries({ queryKey: ["classes"] });
      const row: ClassPlan = { studio_id: null, notes: null, updated_at: new Date().toISOString(), ...c };
      const prev = patchClassList(qc, session?.user.id, (list) => [row, ...list]);
      qc.setQueryData(["classes", c.id], row);
      return { prev };
    },
    onError: (_e, c, ctx) => {
      if (ctx?.prev) qc.setQueryData(["classes", session?.user.id], ctx.prev);
      qc.removeQueries({ queryKey: ["classes", c.id] });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["classes"] }),
  });
  return withId(m);
}

export function useUpdateClass() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async ({ id, ...patch }: Partial<ClassPlan> & { id: string }) =>
      must(await supabase.from("classes").update(patch).eq("id", id).select().single<ClassPlan>()),
    onMutate: async ({ id, ...patch }) => {
      await qc.cancelQueries({ queryKey: ["classes"] });
      const prevOne = qc.getQueryData<ClassPlan>(["classes", id]);
      const prev = patchClassList(qc, session?.user.id, (list) => list.map((x) => (x.id === id ? { ...x, ...patch } : x)));
      if (prevOne) qc.setQueryData(["classes", id], { ...prevOne, ...patch });
      return { prev, prevOne };
    },
    onError: (_e, v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["classes", session?.user.id], ctx.prev);
      if (ctx?.prevOne) qc.setQueryData(["classes", v.id], ctx.prevOne);
    },
    onSettled: (_d, _e, v) => {
      qc.invalidateQueries({ queryKey: ["classes"] });
      qc.invalidateQueries({ queryKey: ["classes", v.id] });
    },
  });
}

export function useDeleteClass() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async (id: string) => must(await supabase.from("classes").delete().eq("id", id).select()),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ["classes"] });
      const prev = patchClassList(qc, session?.user.id, (list) => list.filter((x) => x.id !== id));
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["classes", session?.user.id], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["classes"] }),
  });
}

/**
 * Re-create a class and its items with their original ids (undo for delete).
 * Class logs that pointed at the class were set to null on delete and are not relinked.
 */
export function useRestoreClass() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async ({ cls, items }: { cls: ClassPlan; items: ClassItem[] }) => {
      const uid = session!.user.id;
      must(await supabase.from("classes").insert({ ...cls, owner_id: uid }).select());
      if (items.length) must(await supabase.from("class_items").insert(items.map((i) => ({ ...i, class_id: cls.id, owner_id: uid }))).select());
      return cls;
    },
    onMutate: async ({ cls, items }) => {
      patchClassList(qc, session?.user.id, (list) => (list.some((x) => x.id === cls.id) ? list : [cls, ...list].sort(byUpdated)));
      qc.setQueryData(["classes", cls.id], cls);
      qc.setQueryData(["class_items", cls.id], items);
    },
    onSettled: (_d, _e, v) => {
      qc.invalidateQueries({ queryKey: ["classes"] });
      qc.invalidateQueries({ queryKey: ["class_items", v.cls.id] });
    },
  });
}

/** Copy a class and its items as "Title (copy)". Returns the new class. */
export function useDuplicateClass() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async ({ cls, items, newId: id }: { cls: ClassPlan; items: ClassItem[]; newId: string }) => {
      const uid = session!.user.id;
      const { id: _oldId, updated_at: _u, ...rest } = cls;
      const created = must(await supabase.from("classes").insert({ ...rest, id, title: `${cls.title} (copy)`, owner_id: uid }).select().single<ClassPlan>());
      if (items.length) {
        const rows = items.map((i) => {
          const { id: _iid, ...r } = i;
          return { ...r, id: newId(), class_id: id, owner_id: uid };
        });
        must(await supabase.from("class_items").insert(rows).select());
      }
      return created;
    },
    onMutate: async ({ cls, newId: id }) => {
      const row: ClassPlan = { ...cls, id, title: `${cls.title} (copy)`, updated_at: new Date().toISOString() };
      patchClassList(qc, session?.user.id, (list) => [row, ...list]);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["classes"] }),
  });
}

/** Sort by position, then keep insertion order for ties. */
const byPosition = (a: ClassItem, b: ClassItem) => a.position - b.position;

export function useAddClassItem() {
  const qc = useQueryClient();
  const { session } = useAuth();
  const m = useMutation({
    mutationFn: async (item: ClassItem) =>
      must(await supabase.from("class_items").insert({ ...item, owner_id: session!.user.id }).select().single<ClassItem>()),
    onMutate: async (item) => {
      await qc.cancelQueries({ queryKey: ["class_items", item.class_id] });
      const prev = qc.getQueryData<ClassItem[]>(["class_items", item.class_id]);
      if (prev && !prev.some((x) => x.id === item.id)) {
        qc.setQueryData(["class_items", item.class_id], [...prev, item].sort(byPosition));
      }
      return { prev };
    },
    onError: (_e, v, ctx) => ctx?.prev && qc.setQueryData(["class_items", v.class_id], ctx.prev),
    onSettled: (_d, _e, v) => qc.invalidateQueries({ queryKey: ["class_items", v.class_id] }),
  });
  return withId(m);
}

export function useUpdateClassItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, class_id, ...patch }: Partial<ClassItem> & { id: string; class_id: string }) =>
      must(await supabase.from("class_items").update(patch).eq("id", id).select().single<ClassItem>()),
    onMutate: async ({ id, class_id, ...patch }) => {
      await qc.cancelQueries({ queryKey: ["class_items", class_id] });
      const prev = qc.getQueryData<ClassItem[]>(["class_items", class_id]);
      if (prev) qc.setQueryData(["class_items", class_id], prev.map((x) => (x.id === id ? { ...x, ...patch } : x)));
      return { prev };
    },
    onError: (_e, v, ctx) => ctx?.prev && qc.setQueryData(["class_items", v.class_id], ctx.prev),
    onSettled: (_d, _e, v) => qc.invalidateQueries({ queryKey: ["class_items", v.class_id] }),
  });
}

export function useDeleteClassItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string; class_id: string }) => must(await supabase.from("class_items").delete().eq("id", id).select()),
    onMutate: async ({ id, class_id }) => {
      await qc.cancelQueries({ queryKey: ["class_items", class_id] });
      const prev = qc.getQueryData<ClassItem[]>(["class_items", class_id]);
      if (prev) qc.setQueryData(["class_items", class_id], prev.filter((x) => x.id !== id));
      return { prev };
    },
    onError: (_e, v, ctx) => ctx?.prev && qc.setQueryData(["class_items", v.class_id], ctx.prev),
    onSettled: (_d, _e, v) => qc.invalidateQueries({ queryKey: ["class_items", v.class_id] }),
  });
}

/** Persist a new order: one update per moved row, optimistic in the cache. */
export function useReorderClassItems() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ class_id, ids }: { class_id: string; ids: string[] }) => {
      const updates = ids.map((id, position) => supabase.from("class_items").update({ position }).eq("id", id));
      const results = await Promise.all(updates);
      const failed = results.find((r) => r.error);
      if (failed?.error) throw new Error(failed.error.message);
      return class_id;
    },
    onMutate: async ({ class_id, ids }) => {
      await qc.cancelQueries({ queryKey: ["class_items", class_id] });
      const prev = qc.getQueryData<ClassItem[]>(["class_items", class_id]);
      if (prev) {
        const byId = new Map(prev.map((i) => [i.id, i]));
        qc.setQueryData(
          ["class_items", class_id],
          ids.map((id, position) => ({ ...byId.get(id)!, position }))
        );
      }
      return { prev };
    },
    onError: (_e, v, ctx) => ctx?.prev && qc.setQueryData(["class_items", v.class_id], ctx.prev),
    onSettled: (_d, _e, v) => qc.invalidateQueries({ queryKey: ["class_items", v.class_id] }),
  });
}

// ---- Money ----
export function useClassLogs(range?: { from: string; to: string }) {
  const { session } = useAuth();
  return useQuery({
    queryKey: ["class_logs", range ?? "all", session?.user.id],
    enabled: !!session,
    queryFn: async () => {
      let q = supabase.from("class_logs").select("*").eq("owner_id", session!.user.id).order("taught_at", { ascending: false });
      if (range) q = q.gte("taught_at", range.from).lt("taught_at", range.to);
      return must(await q.returns<ClassLog[]>());
    },
  });
}

/** Fields needed to record a taught class; schedule columns are optional and default to a confirmed taught session. */
export type LogInsert = Pick<ClassLog, "class_id" | "studio_id" | "taught_at" | "length_min" | "headcount" | "pay_cents" | "currency" | "what_worked" | "next_time"> &
  Partial<Pick<ClassLog, "status" | "slot_id" | "scheduled_at" | "title" | "cancellation_fee_cents" | "cancelled_reason" | "confirmed_at" | "calendar_event_id">>;

export function useLogClass() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async (log: LogInsert) =>
      must(
        await supabase
          .from("class_logs")
          .insert({
            status: "taught",
            scheduled_at: log.taught_at,
            confirmed_at: new Date().toISOString(),
            cancellation_fee_cents: 0,
            ...log,
            owner_id: session!.user.id,
          })
          .select()
          .single<ClassLog>()
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["class_logs"] }),
  });
}

export function useUpdateClassLog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...patch }: Partial<ClassLog> & { id: string }) =>
      must(await supabase.from("class_logs").update(patch).eq("id", id).select().single<ClassLog>()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["class_logs"] }),
  });
}

// ---- Helpers ----
export function monthRange(d = new Date()) {
  const from = new Date(d.getFullYear(), d.getMonth(), 1);
  const to = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return { from: from.toISOString(), to: to.toISOString() };
}

export function yearRange(d = new Date()) {
  return { from: new Date(d.getFullYear(), 0, 1).toISOString(), to: new Date(d.getFullYear() + 1, 0, 1).toISOString() };
}

export function formatMoney(cents: number, currency = "EUR") {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
}

// ---- Invoices ----
export type Invoice = {
  id: string;
  studio_id: string;
  number: string;
  period_start: string;
  period_end: string;
  issued_at: string;
  due_at: string | null;
  total_cents: number;
  currency: string;
  status: "draft" | "sent" | "paid" | "void";
};

export function useInvoices() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ["invoices", session?.user.id],
    enabled: !!session,
    queryFn: async () =>
      must(await supabase.from("invoices").select("*").eq("owner_id", session!.user.id).order("issued_at", { ascending: false }).returns<Invoice[]>()),
  });
}

/**
 * Create an invoice for a studio covering the given logs: allocates the next
 * number from the profile, inserts the invoice, stamps invoice_id on the logs.
 */
export function useCreateInvoice() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async ({ studio, logs, periodStart, periodEnd }: { studio: Studio; logs: ClassLog[]; periodStart: Date; periodEnd: Date }) => {
      const uid = session!.user.id;
      const profile = must(await supabase.from("profiles").select("invoice_prefix,next_invoice_number").eq("id", uid).single<Pick<Profile, "invoice_prefix" | "next_invoice_number">>());
      const number = `${profile.invoice_prefix}-${String(profile.next_invoice_number).padStart(4, "0")}`;
      const total = logs.reduce((s, l) => s + sessionValue(l), 0);
      const due = new Date(); due.setDate(due.getDate() + 14);
      const inv = must(
        await supabase
          .from("invoices")
          .insert({
            owner_id: uid,
            studio_id: studio.id,
            number,
            period_start: periodStart.toISOString().slice(0, 10),
            period_end: periodEnd.toISOString().slice(0, 10),
            due_at: due.toISOString().slice(0, 10),
            total_cents: total,
            currency: studio.currency,
            status: "sent",
          })
          .select()
          .single<Invoice>()
      );
      await supabase.from("profiles").update({ next_invoice_number: profile.next_invoice_number + 1 }).eq("id", uid);
      if (logs.length) await supabase.from("class_logs").update({ invoice_id: inv.id }).in("id", logs.map((l) => l.id));
      return inv;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["class_logs"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
    },
  });
}

export function useMarkInvoicePaid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (inv: Invoice) => {
      const paid_at = new Date().toISOString();
      must(await supabase.from("invoices").update({ status: "paid" }).eq("id", inv.id).select());
      must(await supabase.from("class_logs").update({ paid_at }).eq("invoice_id", inv.id).select());
      return inv;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["class_logs"] });
    },
  });
}
