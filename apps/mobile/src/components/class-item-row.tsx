import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, View } from "react-native";
import Sortable from "react-native-sortables";

import { SpringDots } from "@/components/spring-dots";
import { Row, Text, useColors } from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";
import type { ClassItem } from "@/lib/data";

export function minutes(sec: number) {
  const m = Math.round(sec / 60);
  return `${m} min`;
}

export function ClassItemRow({
  item,
  brand,
  springChange,
  onPress,
}: {
  item: ClassItem;
  brand: "balanced_body" | "merrithew" | "generic";
  /** true when the springs differ from the previous spring exercise */
  springChange: boolean;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <View style={[styles.row, { backgroundColor: c.surface }]}>
      <Pressable onPress={onPress} style={styles.body} accessibilityRole="button">
        <Row style={{ justifyContent: "space-between" }}>
          <Text variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
            {item.name}
          </Text>
          <Text variant="small" tone="textMuted">
            {minutes(item.duration_sec)}
          </Text>
        </Row>
        <Row style={{ marginTop: 2 }}>
          {item.springs ? <SpringDots springs={item.springs} brand={brand} /> : null}
          {springChange ? (
            <Text variant="small" tone="textSecondary">
              spring change
            </Text>
          ) : null}
          {item.cues[0] ? (
            <Text variant="small" tone="textMuted" numberOfLines={1} style={{ flex: 1 }}>
              {item.springs || springChange ? "· " : ""}
              {item.cues[0]}
            </Text>
          ) : null}
        </Row>
      </Pressable>
      <Sortable.Handle>
        <View style={styles.handle} accessibilityLabel="Drag to reorder">
          <Ionicons name="reorder-three-outline" size={24} color={c.textMuted} />
        </View>
      </Sortable.Handle>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", borderRadius: Radius.md, overflow: "hidden" },
  body: { flex: 1, paddingVertical: Spacing.sm + 2, paddingLeft: Spacing.md },
  handle: { width: 48, alignSelf: "stretch", alignItems: "center", justifyContent: "center" },
});
