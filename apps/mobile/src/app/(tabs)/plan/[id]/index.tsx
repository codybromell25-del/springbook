import Ionicons from "@expo/vector-icons/Ionicons";
import { countSpringChanges } from "@springnotes/shared";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo } from "react";
import { Alert, StyleSheet, View } from "react-native";
import Animated, { useAnimatedRef } from "react-native-reanimated";
import Sortable, { type SortableGridRenderItem } from "react-native-sortables";

import { ClassItemRow } from "@/components/class-item-row";
import { Button, Card, Row, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Spacing } from "@/constants/theme";
import {
  useClass,
  useClassItems,
  useDeleteClass,
  useReorderClassItems,
  useStudios,
  type ClassItem,
} from "@/lib/data";

/**
 * The class builder. Items are a flat ordered list (blocks are a label on each
 * item, so dragging across blocks is natural). Time and spring-change totals
 * update live as you reorder.
 */
export default function ClassBuilder() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const c = useColors();
  const cls = useClass(id);
  const items = useClassItems(id);
  const studios = useStudios();
  const reorder = useReorderClassItems();
  const remove = useDeleteClass();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();

  const brand = studios.data?.find((s) => s.id === cls.data?.studio_id)?.reformer_brand ?? "generic";
  const list = items.data ?? [];

  const totalSec = list.reduce((s, i) => s + i.duration_sec, 0);
  const springChanges = countSpringChanges(list.map((i) => i.springs));
  const targetSec = (cls.data?.length_min ?? 55) * 60;
  const over = totalSec - targetSec;

  // Which rows introduce a spring change (for the inline label)
  const changeAt = useMemo(() => {
    const flags: Record<string, boolean> = {};
    let prev: ClassItem["springs"] = null;
    for (const i of list) {
      if (!i.springs) continue;
      flags[i.id] = !!prev && JSON.stringify(prev) !== JSON.stringify(i.springs);
      prev = i.springs;
    }
    return flags;
  }, [list]);

  const renderItem = useCallback<SortableGridRenderItem<ClassItem>>(
    ({ item }) => (
      <ClassItemRow
        item={item}
        brand={brand}
        springChange={!!changeAt[item.id]}
        onPress={() => router.push({ pathname: "/(tabs)/plan/[id]/item", params: { id: id!, itemId: item.id } })}
      />
    ),
    [brand, changeAt, id, router]
  );

  function confirmDelete() {
    Alert.alert("Delete this class?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await remove.mutateAsync(id!);
          router.back();
        },
      },
    ]);
  }

  return (
    <Screen padded={false}>
      <Row style={{ justifyContent: "space-between", paddingHorizontal: Spacing.sm, paddingVertical: Spacing.sm }}>
        <Button title="‹ Classes" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44 }} />
        <Row>
          <Button title="Card" kind="ghost" onPress={() => router.push({ pathname: "/(tabs)/plan/[id]/card", params: { id: id! } })} style={{ minHeight: 44 }} />
          <Button title="Delete" kind="danger" onPress={confirmDelete} style={{ minHeight: 44 }} />
        </Row>
      </Row>

      <Animated.ScrollView ref={scrollRef} contentContainerStyle={{ paddingHorizontal: Spacing.md, paddingBottom: 120 }}>
        <Text variant="title">{cls.data?.title ?? "…"}</Text>
        <Text tone="textSecondary">
          {cls.data?.apparatus === "mat" ? "Mat" : "Reformer"} · {cls.data?.length_min} min · {cls.data?.level}
        </Text>
        <Spacer />

        <Row style={{ gap: Spacing.sm }}>
          <Card style={{ flex: 1, paddingVertical: Spacing.sm }}>
            <Text variant="small" tone="textSecondary">Time</Text>
            <Text variant="heading" tone={over > 120 ? "danger" : "text"}>
              {Math.round(totalSec / 60)} <Text tone="textMuted">/ {cls.data?.length_min}</Text>
            </Text>
          </Card>
          <Card style={{ flex: 1, paddingVertical: Spacing.sm }}>
            <Text variant="small" tone="textSecondary">Spring changes</Text>
            <Text variant="heading">{springChanges}</Text>
          </Card>
          <Card style={{ flex: 1, paddingVertical: Spacing.sm }}>
            <Text variant="small" tone="textSecondary">Exercises</Text>
            <Text variant="heading">{list.length}</Text>
          </Card>
        </Row>
        <Spacer />

        {list.length === 0 ? (
          <Card style={{ alignItems: "center", paddingVertical: Spacing.xl }}>
            <Ionicons name="add-circle-outline" size={32} color={c.textMuted} />
            <Spacer size="sm" />
            <Text tone="textSecondary" style={{ textAlign: "center" }}>
              Add exercises from your library. Drag the handle to reorder — the spring-change count updates as you go.
            </Text>
          </Card>
        ) : (
          <Sortable.Grid
            data={list}
            columns={1}
            rowGap={Spacing.xs}
            customHandle
            hapticsEnabled
            scrollableRef={scrollRef}
            renderItem={renderItem}
            keyExtractor={(i) => i.id}
            onDragEnd={({ data }) => {
              if (data === list) return;
              reorder.mutate({ class_id: id!, ids: data.map((i) => i.id) });
            }}
          />
        )}
      </Animated.ScrollView>

      <View style={[styles.footer, { backgroundColor: c.background, borderTopColor: c.border }]}>
        <Button title="Add exercise" kind="secondary" style={{ flex: 1 }} onPress={() => router.push({ pathname: "/(tabs)/plan/[id]/add", params: { id: id! } })} />
        <Button
          title="Run-through"
          style={{ flex: 1 }}
          disabled={list.length === 0}
          onPress={() => router.push({ pathname: "/(tabs)/plan/[id]/run", params: { id: id! } })}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
