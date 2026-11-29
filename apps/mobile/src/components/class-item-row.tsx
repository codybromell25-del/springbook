import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, View } from "react-native";
import Sortable from "react-native-sortables";

import { SpringDots } from "@/components/spring-dots";
import { Eyebrow, Row, Text, useColors } from "@/components/ui";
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
  blockHeader,
  onPress,
  onLongPress,
  draggable = true,
}: {
  item: ClassItem;
  brand: "balanced_body" | "merrithew" | "generic";
  /** true when the springs differ from the previous spring exercise */
  springChange: boolean;
  /** Eyebrow drawn above the row when this item starts a new block run. */
  blockHeader?: string;
  onPress: () => void;
  onLongPress?: () => void;
  draggable?: boolean;
}) {
  const c = useColors();
  return (
    <View>
      {blockHeader ? (
        <Eyebrow style={{ paddingTop: Spacing.sm, paddingBottom: Spacing.xs, paddingLeft: Spacing.xs }}>{blockHeader}</Eyebrow>
      ) : null}
      <View style={[styles.row, { backgroundColor: c.surface }]}>
        <Pressable onPress={onPress} onLongPress={onLongPress} delayLongPress={350} style={styles.body} accessibilityRole="button">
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
        {draggable ? (
          <Sortable.Handle>
            <View style={styles.handle} accessibilityLabel="Drag to reorder">
              <Ionicons name="reorder-three-outline" size={24} color={c.textMuted} />
            </View>
          </Sortable.Handle>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", borderRadius: Radius.md, overflow: "hidden" },
  body: { flex: 1, paddingVertical: Spacing.sm + 2, paddingLeft: Spacing.md },
  handle: { width: 48, alignSelf: "stretch", alignItems: "center", justifyContent: "center" },
});
