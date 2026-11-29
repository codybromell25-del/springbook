/**
 * Smart defaults for the class builder: auto-block by movement pattern,
 * "same springs" suggestions, and a spring-tidy that reorders within blocks.
 * Pure functions — no React, no Supabase — so they are easy to test.
 */
import { countSpringChanges, springSettingEquals } from "@springnotes/shared";

import type { ClassItem, Exercise, SpringSetting } from "./data";

export type Block = ClassItem["block"];

export const BLOCK_LABEL: Record<Block, string> = {
  warm_up: "Warm-up",
  centre: "Centre",
  standing: "Standing",
  finish: "Finish",
  custom: "",
};

const CENTRE = new Set(["abdominals", "spinal_articulation", "hip_work", "arm_work", "back_extension", "lateral_flexion", "rotation"]);
const STANDING = new Set(["standing", "balance", "jumping"]);
const OPENERS = new Set(["footwork", "stretch", "mobility"]);
const CLOSERS = new Set(["stretch", "mobility"]);

/**
 * Pick a block for an exercise being appended to a class.
 * `index` is where it will land (= current length) and `targetCount` roughly how
 * many exercises a class of this length holds, so stretch/mobility near the end
 * reads as "finish" while the same pattern at the start reads as "warm-up".
 */
export function blockForPattern(pattern: string | null | undefined, index: number, targetCount = 14): Block {
  const p = (pattern ?? "").toLowerCase().replace(/[\s-]+/g, "_");
  if (!p) return "custom";
  const nearEnd = index >= Math.max(3, Math.floor(targetCount * 0.7));
  const nearStart = index < Math.max(2, Math.floor(targetCount * 0.25));
  if (CLOSERS.has(p) && nearEnd) return "finish";
  if (OPENERS.has(p) && (nearStart || !nearEnd)) return p === "footwork" ? "warm_up" : nearStart ? "warm_up" : "centre";
  if (CENTRE.has(p)) return "centre";
  if (STANDING.has(p)) return "standing";
  return "custom";
}

/** Rough exercise count for a class length (≈ 4 min per exercise). */
export function targetCountFor(lengthMin: number | undefined) {
  return Math.max(8, Math.round((lengthMin ?? 55) / 4));
}

/** True when this item starts a new contiguous run of a block (so a header is drawn above it). */
export function startsBlockRun(list: ClassItem[], index: number): boolean {
  const item = list[index];
  if (!item || item.block === "custom") return false;
  return index === 0 || list[index - 1]!.block !== item.block;
}

/**
 * Up to `limit` exercises whose springs equal `springs`, excluding ids already
 * in the class. Mat (null springs) returns nothing — there is nothing to match.
 */
export function suggestSameSprings(exercises: Exercise[], springs: SpringSetting | null | undefined, excludeIds: Set<string>, limit = 6): Exercise[] {
  if (!springs || Object.keys(springs).length === 0) return [];
  const out: Exercise[] = [];
  for (const e of exercises) {
    if (excludeIds.has(e.id) || !e.springs) continue;
    if (springSettingEquals(e.springs, springs)) out.push(e);
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * Reorder items *within each contiguous block run* so that spring changes are
 * minimised: greedy nearest-neighbour by spring equality, stable otherwise.
 * Items with no springs (mat) float with their original relative order.
 * Returns the same array instance when nothing would change.
 */
export function tidySprings(list: ClassItem[]): ClassItem[] {
  if (list.length < 3) return list;
  const out: ClassItem[] = [];
  let i = 0;
  while (i < list.length) {
    let j = i;
    while (j < list.length && list[j]!.block === list[i]!.block) j++;
    out.push(...tidyRun(list.slice(i, j), out.length ? out[out.length - 1]!.springs : null));
    i = j;
  }
  const changed = out.some((it, k) => it.id !== list[k]!.id);
  if (!changed) return list;
  return countSpringChanges(out.map((x) => x.springs)) < countSpringChanges(list.map((x) => x.springs)) ? out : list;
}

function tidyRun(run: ClassItem[], prevSprings: SpringSetting | null): ClassItem[] {
  if (run.length < 2) return run;
  const remaining = run.slice();
  const out: ClassItem[] = [];
  let cur = prevSprings;
  // Keep the first item fixed so the block still opens the way the teacher built it,
  // unless there is a carried-over spring setting we can match immediately.
  while (remaining.length) {
    let pick = 0;
    if (cur) {
      const k = remaining.findIndex((r) => r.springs && springSettingEquals(r.springs, cur!));
      if (k >= 0) pick = k;
    }
    const [item] = remaining.splice(pick, 1);
    out.push(item!);
    if (item!.springs) cur = item!.springs;
  }
  return out;
}

export { countSpringChanges };
