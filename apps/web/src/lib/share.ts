import "server-only";

import { getAdminSupabase } from "@/lib/supabase/admin";
import type { SpringSetting } from "@springnotes/shared";

export type SharedClass = {
  token: string;
  title: string;
  apparatus: "mat" | "reformer";
  level: "beginner" | "intermediate" | "advanced";
  length_min: number;
  notes: string | null;
  studio: { name: string; reformer_brand: "balanced_body" | "merrithew" | "generic" } | null;
  items: SharedItem[];
};

export type SharedItem = {
  id: string;
  block: "warm_up" | "centre" | "standing" | "finish" | "custom";
  block_label: string | null;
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

type ShareRow = {
  token: string;
  class_id: string;
  revoked_at: string | null;
  classes: {
    title: string;
    apparatus: SharedClass["apparatus"];
    level: SharedClass["level"];
    length_min: number;
    notes: string | null;
    studios: { name: string; reformer_brand: NonNullable<SharedClass["studio"]>["reformer_brand"] } | null;
  } | null;
};

/** Resolve a share token to its class card. Null when missing, revoked, or unconfigured. */
export async function loadSharedClass(token: string): Promise<SharedClass | null> {
  if (!/^[A-Za-z0-9_-]{8,32}$/.test(token)) return null;
  const admin = getAdminSupabase();
  if (!admin) return null;

  const { data: share } = await admin
    .from("class_shares")
    .select(
      "token, class_id, revoked_at, classes ( title, apparatus, level, length_min, notes, studios ( name, reformer_brand ) )"
    )
    .eq("token", token)
    .maybeSingle<ShareRow>();

  if (!share || share.revoked_at || !share.classes) return null;

  const { data: items } = await admin
    .from("class_items")
    .select("id, block, block_label, position, name, duration_sec, springs, bar, headrest, straps, cues, note")
    .eq("class_id", share.class_id)
    .order("position", { ascending: true })
    .returns<SharedItem[]>();

  const c = share.classes;
  return {
    token: share.token,
    title: c.title,
    apparatus: c.apparatus,
    level: c.level,
    length_min: c.length_min,
    notes: c.notes,
    studio: c.studios ? { name: c.studios.name, reformer_brand: c.studios.reformer_brand } : null,
    items: (items ?? []).map((i) => ({ ...i, cues: i.cues ?? [], springs: i.springs ?? null })),
  };
}
