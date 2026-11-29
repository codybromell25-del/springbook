/**
 * Data access layer. Screens only ever import hooks from here, so the storage
 * engine (Supabase direct today, PowerSync later) can change in one place.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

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
};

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

export function useUpsertExercise() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async (e: Partial<Exercise> & { name: string; apparatus: Apparatus }) =>
      must(await supabase.from("exercises").upsert({ ...e, owner_id: session!.user.id }).select().single<Exercise>()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["exercises"] }),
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

export function useClassItems(classId: string | undefined) {
  return useQuery({
    queryKey: ["class_items", classId],
    enabled: !!classId,
    queryFn: async () =>
      must(await supabase.from("class_items").select("*").eq("class_id", classId!).order("position").returns<ClassItem[]>()),
  });
}

export function useCreateClass() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async (c: Pick<ClassPlan, "title" | "apparatus" | "level" | "length_min"> & { studio_id?: string | null }) =>
      must(await supabase.from("classes").insert({ ...c, owner_id: session!.user.id }).select().single<ClassPlan>()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["classes"] }),
  });
}

export function useUpdateClass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...patch }: Partial<ClassPlan> & { id: string }) =>
      must(await supabase.from("classes").update(patch).eq("id", id).select().single<ClassPlan>()),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ["classes"] });
      qc.invalidateQueries({ queryKey: ["classes", v.id] });
    },
  });
}

export function useDeleteClass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => must(await supabase.from("classes").delete().eq("id", id).select()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["classes"] }),
  });
}

export function useAddClassItem() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async (item: Omit<ClassItem, "id"> ) =>
      must(await supabase.from("class_items").insert({ ...item, owner_id: session!.user.id }).select().single<ClassItem>()),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ["class_items", v.class_id] }),
  });
}

export function useUpdateClassItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, class_id, ...patch }: Partial<ClassItem> & { id: string; class_id: string }) =>
      must(await supabase.from("class_items").update(patch).eq("id", id).select().single<ClassItem>()),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ["class_items", v.class_id] }),
  });
}

export function useDeleteClassItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string; class_id: string }) => must(await supabase.from("class_items").delete().eq("id", id).select()),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ["class_items", v.class_id] }),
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

export function useLogClass() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async (log: Omit<ClassLog, "id" | "invoice_id" | "paid_at">) =>
      must(await supabase.from("class_logs").insert({ ...log, owner_id: session!.user.id }).select().single<ClassLog>()),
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
      const total = logs.reduce((s, l) => s + l.pay_cents, 0);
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
