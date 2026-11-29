/**
 * Springs are stored as abstract weights so a class plan is portable between
 * studios. Each studio sets its reformer brand, and the UI renders that brand's
 * colours. (Balanced Body blue = light; Merrithew blue = medium — the classic trap.)
 */
export type SpringWeight = "very_light" | "light" | "medium" | "heavy";

export const SPRING_WEIGHTS: SpringWeight[] = ["very_light", "light", "medium", "heavy"];

export const SPRING_WEIGHT_LABEL: Record<SpringWeight, string> = {
  very_light: "Very light",
  light: "Light",
  medium: "Medium",
  heavy: "Heavy",
};

export type ReformerBrand = "balanced_body" | "merrithew" | "generic";

export const REFORMER_BRANDS: { id: ReformerBrand; label: string }[] = [
  { id: "balanced_body", label: "Balanced Body / Allegro" },
  { id: "merrithew", label: "Merrithew / STOTT" },
  { id: "generic", label: "Other / not sure" },
];

/** Hex colours per brand, keyed by abstract weight. Public manufacturer specs. */
export const SPRING_COLOURS: Record<ReformerBrand, Record<SpringWeight, string>> = {
  balanced_body: {
    very_light: "#F2C94C", // yellow
    light: "#2F80ED", // blue
    medium: "#EB5757", // red
    heavy: "#27AE60", // green
  },
  merrithew: {
    very_light: "#FFFFFF", // white (25%)
    light: "#2F80ED", // blue (50%)  — note: Merrithew calls this "medium"
    medium: "#EB5757", // red (100%)
    heavy: "#111111", // black (125%)
  },
  generic: {
    very_light: "#D9D9D9",
    light: "#A6A6A6",
    medium: "#595959",
    heavy: "#111111",
  },
};

/** A spring setting for one exercise: how many of each weight. */
export type SpringSetting = Partial<Record<SpringWeight, number>>;

export function springSettingEquals(a: SpringSetting, b: SpringSetting): boolean {
  return SPRING_WEIGHTS.every((w) => (a[w] ?? 0) === (b[w] ?? 0));
}

/** Count how many times the room has to change springs across an ordered class. */
export function countSpringChanges(settings: (SpringSetting | null | undefined)[]): number {
  let changes = 0;
  let prev: SpringSetting | null = null;
  for (const s of settings) {
    if (!s) continue; // mat / no-spring exercise doesn't count
    if (prev && !springSettingEquals(prev, s)) changes++;
    prev = s;
  }
  return changes;
}

export function springSettingLabel(s: SpringSetting | null | undefined): string {
  if (!s) return "—";
  const parts = SPRING_WEIGHTS.filter((w) => (s[w] ?? 0) > 0).map(
    (w) => `${s[w]} ${SPRING_WEIGHT_LABEL[w].toLowerCase()}`
  );
  return parts.length ? parts.join(" + ") : "No springs";
}
