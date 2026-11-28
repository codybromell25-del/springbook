import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet } from "react-native";

import { SpringDots } from "@/components/spring-dots";
import { Button, Card, Input, Row, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";
import { useAddClassItem, useClass, useClassItems, useExercises, useStudios, type Exercise } from "@/lib/data";

/**
 * Pick exercises from the library. Tapping adds immediately (with a haptic)
 * and keeps the picker open so a whole class can be built in one pass.
 */
export default function AddExercise() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const c = useColors();
  const cls = useClass(id);
  const items = useClassItems(id);
  const studios = useStudios();
  const add = useAddClassItem();
  const [search, setSearch] = useState("");
  const [added, setAdded] = useState<Record<string, number>>({});

  const apparatus = cls.data?.apparatus ?? "reformer";
  const exercises = useExercises(apparatus);
  const brand = studios.data?.find((s) => s.id === cls.data?.studio_id)?.reformer_brand ?? "generic";

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = exercises.data ?? [];
    return q ? list.filter((e) => e.name.toLowerCase().includes(q) || e.movement_pattern?.includes(q)) : list;
  }, [exercises.data, search]);

  async function pick(e: Exercise) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setAdded((a) => ({ ...a, [e.id]: (a[e.id] ?? 0) + 1 }));
    const position = (items.data?.length ?? 0) + Object.values(added).reduce((s, n) => s + n, 0);
    await add.mutateAsync({
      class_id: id!,
      exercise_id: e.id,
      block: "custom",
      position,
      name: e.name,
      duration_sec: e.default_duration_sec,
      springs: e.springs,
      bar: e.bar,
      headrest: e.headrest,
      straps: e.straps,
      cues: e.cues,
      note: null,
    });
  }

  const count = Object.values(added).reduce((s, n) => s + n, 0);

  return (
    <Screen>
      <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
        <Text variant="heading">Add exercises</Text>
        <Button title={count ? `Done (${count})` : "Done"} onPress={() => router.back()} style={{ minHeight: 44 }} />
      </Row>
      <Input placeholder={`Search ${apparatus} exercises`} value={search} onChangeText={setSearch} autoFocus clearButtonMode="while-editing" />
      <Spacer size="sm" />
      <FlatList
        data={filtered}
        keyExtractor={(e) => e.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: Spacing.xs, paddingBottom: Spacing.xxl }}
        renderItem={({ item }) => {
          const n = added[item.id] ?? 0;
          return (
            <Pressable onPress={() => pick(item)} accessibilityRole="button">
              {({ pressed }) => (
                <Card style={[styles.row, { opacity: pressed ? 0.6 : 1, borderColor: n ? c.accent : "transparent" }]}>
                  <Row style={{ justifyContent: "space-between" }}>
                    <Text variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
                      {item.name}
                    </Text>
                    {item.springs ? <SpringDots springs={item.springs} brand={brand} /> : null}
                    {n ? (
                      <Text variant="small" style={{ fontWeight: "700" }}>
                        ×{n}
                      </Text>
                    ) : null}
                  </Row>
                  <Text variant="small" tone="textMuted">
                    {item.movement_pattern?.replace(/_/g, " ")} · {Math.round(item.default_duration_sec / 60)} min
                  </Text>
                </Card>
              )}
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: Spacing.sm, borderWidth: 1, borderRadius: Radius.md },
});
