/**
 * The class a new instructor starts from: a classic 55-minute intermediate
 * reformer sequence built from the starter library (exercises.owner_id is null).
 *
 * Exercises are matched by name rather than by guessed ids, with a loose
 * "contains" fallback so small naming differences in the seed don't break it.
 */
import type { ClassItem, ClassPlan, Exercise } from "./data";
import { supabase } from "./supabase";

type Pick_ = { names: string[]; block: ClassItem["block"]; sec: number };

/** In teaching order. `names` are tried exact first, then as "contains" matches. */
const SEQUENCE: Pick_[] = [
  { names: ["Footwork: Toes"], block: "warm_up", sec: 180 },
  { names: ["Footwork: Heels"], block: "warm_up", sec: 180 },
  { names: ["Footwork: Running", "Running"], block: "warm_up", sec: 180 },
  { names: ["The Hundred", "Hundred"], block: "warm_up", sec: 240 },
  { names: ["Overhead"], block: "centre", sec: 240 },
  { names: ["Coordination"], block: "centre", sec: 240 },
  { names: ["Short Spine Massage"], block: "centre", sec: 240 },
  { names: ["Semi Circle", "Semi-Circle"], block: "centre", sec: 240 },
  { names: ["Elephant"], block: "standing", sec: 240 },
  { names: ["Long Stretch"], block: "standing", sec: 240 },
  { names: ["Knee Stretches: Round", "Knee Stretches Round"], block: "standing", sec: 240 },
  { names: ["Mermaid"], block: "finish", sec: 300 },
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function match(all: Exercise[], names: string[]): Exercise | undefined {
  for (const n of names) {
    const exact = all.find((e) => norm(e.name) === norm(n));
    if (exact) return exact;
  }
  for (const n of names) {
    const key = norm(n).replace(/^the /, "");
    const loose = all.find((e) => norm(e.name).includes(key));
    if (loose) return loose;
  }
  return undefined;
}

export const STARTER_TITLE = "Classic reformer · 55 min";

export async function createStarterClass(ownerId: string, studioId: string | null): Promise<ClassPlan> {
  const lib = await supabase
    .from("exercises")
    .select("*")
    .is("owner_id", null)
    .eq("apparatus", "reformer")
    .eq("archived", false)
    .returns<Exercise[]>();
  if (lib.error) throw new Error(lib.error.message);

  const picks = SEQUENCE.map((p) => ({ ...p, ex: match(lib.data ?? [], p.names) })).filter((p) => p.ex) as (Pick_ & { ex: Exercise })[];

  const cls = await supabase
    .from("classes")
    .insert({
      owner_id: ownerId,
      title: STARTER_TITLE,
      apparatus: "reformer",
      level: "intermediate",
      length_min: 55,
      studio_id: studioId,
      notes: "A classic sequence to start from. Swap anything — it's yours.",
    })
    .select()
    .single<ClassPlan>();
  if (cls.error) throw new Error(cls.error.message);

  if (picks.length) {
    const rows = picks.map((p, position) => ({
      class_id: cls.data.id,
      owner_id: ownerId,
      exercise_id: p.ex.id,
      block: p.block,
      position,
      name: p.ex.name,
      duration_sec: p.sec,
      springs: p.ex.springs,
      bar: p.ex.bar,
      headrest: p.ex.headrest,
      straps: p.ex.straps,
      cues: p.ex.cues ?? [],
      note: null,
    }));
    const items = await supabase.from("class_items").insert(rows);
    if (items.error) throw new Error(items.error.message);
  }
  return cls.data;
}
