import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";

import { SpringDots } from "@/components/spring-dots";
import { Button, Card, EmptyState, ExerciseThumb, Input, Row, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";
import { useExercises, type Apparatus } from "@/lib/data";

export default function LibraryHome() {
  const c = useColors();
  const router = useRouter();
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
      <Row>
        <Input placeholder="Search exercises" value={search} onChangeText={setSearch} clearButtonMode="while-editing" style={{ flex: 1 }} />
        <Button title="New" kind="secondary" onPress={() => router.push({ pathname: "/(tabs)/library/edit", params: { apparatus } })} style={{ minHeight: 50 }} accessibilityLabel="New exercise" />
      </Row>
      <Spacer size="sm" />

      {exercises.data?.length === 0 ? (
        <EmptyState
          title="Library is empty"
          body="The starter library hasn't loaded yet. Pull to refresh, or add your own exercise."
          action={<Button title="New exercise" onPress={() => router.push({ pathname: "/(tabs)/library/edit", params: { apparatus } })} />}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ gap: Spacing.xs, paddingBottom: Spacing.xxl }}
          refreshing={exercises.isRefetching}
          onRefresh={() => exercises.refetch()}
          renderItem={({ item }) => (
            <Pressable onPress={() => router.push({ pathname: "/(tabs)/library/[id]", params: { id: item.id } })} accessibilityRole="button">
              {({ pressed }) => (
                <Card style={{ paddingVertical: Spacing.sm, opacity: pressed ? 0.7 : 1, flexDirection: "row", alignItems: "center", gap: Spacing.sm }}>
                  <ExerciseThumb path={item.media_paths?.[0]} size={40} />
                  <View style={{ flex: 1 }}>
                    <Row style={{ justifyContent: "space-between" }}>
                      <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>
                        {item.name}
                      </Text>
                      {item.springs ? <SpringDots springs={item.springs} brand="generic" /> : null}
                    </Row>
                    <Text variant="small" tone="textMuted">
                      {item.movement_pattern?.replace(/_/g, " ")} · {Math.round(item.default_duration_sec / 60)} min · {item.level}
                      {item.owner_id ? " · mine" : ""}
                    </Text>
                  </View>
                </Card>
              )}
            </Pressable>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  seg: { paddingHorizontal: Spacing.md, minHeight: 36, justifyContent: "center", borderRadius: Radius.pill },
});
