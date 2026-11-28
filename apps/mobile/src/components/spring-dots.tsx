import { StyleSheet, View } from "react-native";

import { useColors } from "@/components/ui";

/**
 * Spring colours are the one place colour is allowed. Rendered per studio brand
 * because the same abstract weight is a different colour on different beds.
 * Mirrors packages/shared/src/springs.ts (kept inline to avoid a Metro workspace resolver for now).
 */
type Weight = "very_light" | "light" | "medium" | "heavy";
type Brand = "balanced_body" | "merrithew" | "generic";
const ORDER: Weight[] = ["heavy", "medium", "light", "very_light"];
const COLOURS: Record<Brand, Record<Weight, string>> = {
  balanced_body: { very_light: "#F2C94C", light: "#2F80ED", medium: "#EB5757", heavy: "#27AE60" },
  merrithew: { very_light: "#FFFFFF", light: "#2F80ED", medium: "#EB5757", heavy: "#111111" },
  generic: { very_light: "#D9D9D9", light: "#A6A6A6", medium: "#595959", heavy: "#111111" },
};

export function SpringDots({ springs, brand, size = 12 }: { springs: Partial<Record<Weight, number>>; brand: Brand; size?: number }) {
  const c = useColors();
  const dots: Weight[] = [];
  for (const w of ORDER) for (let i = 0; i < (springs[w] ?? 0); i++) dots.push(w);
  if (dots.length === 0) return null;
  return (
    <View style={styles.row} accessibilityLabel={`${dots.length} springs`}>
      {dots.map((w, i) => (
        <View
          key={i}
          style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: COLOURS[brand][w], borderWidth: StyleSheet.hairlineWidth, borderColor: c.border }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row", gap: 3 } });
