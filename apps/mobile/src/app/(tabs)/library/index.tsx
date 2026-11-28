import { useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet } from "react-native";

import { SpringDots } from "@/components/spring-dots";
import { Card, EmptyState, Input, Row, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";
import { useExercises, type Apparatus } from "@/lib/data";

export default function LibraryHome() {
  const c = useColors();
  const [apparatus, setApparatus] = useState<Apparatus>("reformer");
  const [search, setSearch] = useState("");
  const exercises = useExercises(apparatus);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = exercises.data ?? [];
    return q ? list.filter((e) => e.name.toLowerCase().includes(q) || e.movement_pattern?.includes(q)) : list;
  }, [exercises.data, search]);

  return (
    <Screen>
      <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.md }}>
        <Text variant="title">Library</Text>
        <Row>
          {(["reformer", "mat"] as Apparatus[]).map((a) => {
            const on = a === apparatus;
            return (
              <Pressable key={a} onPress={() => setApparatus(a)} style={[styles.seg, { backgroundColor: on ? c.accent : c.surface }]}>
                <Text variant="small" style={{ color: on ? c.accentText : c.text, fontWeight: "600" }}>
                  {a === "mat" ? "Mat" : "Reformer"}
                </Text>
              </Pressable>
            );
          })}
        </Row>
      </Row>
      <Input placeholder="Search exercises" value={search} onChangeText={setSearch} clearButtonMode="while-editing" />
      <Spacer size="sm" />

      {exercises.data?.length === 0 ? (
        <EmptyState title="Library is empty" body="The starter library hasn't loaded yet. Pull to refresh." />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ gap: Spacing.xs, paddingBottom: Spacing.xxl }}
          refreshing={exercises.isRefetching}
          onRefresh={() => exercises.refetch()}
          renderItem={({ item }) => (
            <Card style={{ paddingVertical: Spacing.sm }}>
              <Row style={{ justifyContent: "space-between" }}>
                <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>
                  {item.name}
                </Text>
                {item.springs ? <SpringDots springs={item.springs} brand="generic" /> : null}
              </Row>
              <Text variant="small" tone="textMuted">
                {item.movement_pattern?.replace(/_/g, " ")} · {Math.round(item.default_duration_sec / 60)} min · {item.level}
              </Text>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  seg: { paddingHorizontal: Spacing.md, minHeight: 36, justifyContent: "center", borderRadius: Radius.pill },
});
