import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import ReanimatedSwipeable, { type SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";

import { toast } from "@/components/toast";
import { Button, Card, EmptyState, Eyebrow, Row, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";
import {
  newId,
  useClasses,
  useDeleteClass,
  useDuplicateClass,
  useFetchClassItems,
  useRestoreClass,
  useStudios,
  type ClassPlan,
} from "@/lib/data";

function levelLabel(l: ClassPlan["level"]) {
  return l.charAt(0).toUpperCase() + l.slice(1);
}

export default function PlanHome() {
  const router = useRouter();
  const classes = useClasses();
  const studios = useStudios();
  const remove = useDeleteClass();
  const restore = useRestoreClass();
  const duplicate = useDuplicateClass();
  const fetchItems = useFetchClassItems();
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const studioName = (id: string | null) => studios.data?.find((s) => s.id === id)?.name;

  async function onDuplicate(cls: ClassPlan) {
    setMenuFor(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const items = await fetchItems(cls.id);
    const id = newId();
    duplicate.mutate({ cls, items, newId: id });
    toast(`Duplicated ${cls.title}`, { action: { label: "Open", onPress: () => router.push({ pathname: "/(tabs)/plan/[id]", params: { id } }) } });
  }

  async function onDelete(cls: ClassPlan) {
    setMenuFor(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    const items = await fetchItems(cls.id).catch(() => []);
    const gone = remove.mutateAsync(cls.id).catch(() => undefined);
    toast(`Deleted ${cls.title}`, { action: { label: "Undo", onPress: () => void gone.then(() => restore.mutate({ cls, items })) } });
  }

  return (
    <Screen>
      <Row style={{ justifyContent: "space-between", alignItems: "flex-end", paddingTop: Spacing.sm, paddingBottom: Spacing.md }}>
        <View>
          <Eyebrow>Plan</Eyebrow>
          <Text variant="title">Classes</Text>
        </View>
        <Button title="New class" onPress={() => router.push("/(tabs)/plan/new")} style={{ minHeight: 40 }} />
      </Row>

      {classes.data?.length === 0 ? (
        <EmptyState
          title="No classes yet"
          body="Build your first class in a couple of minutes. Pick mat or reformer, then drag in exercises from your library."
          action={<Button title="Build a class" onPress={() => router.push("/(tabs)/plan/new")} />}
        />
      ) : (
        <FlatList
          data={classes.data ?? []}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ gap: Spacing.sm, paddingBottom: Spacing.xxl }}
          refreshing={classes.isRefetching}
          onRefresh={() => classes.refetch()}
          renderItem={({ item }) => (
            <ClassRow
              item={item}
              studio={studioName(item.studio_id)}
              menuOpen={menuFor === item.id}
              onToggleMenu={() => setMenuFor((m) => (m === item.id ? null : item.id))}
              onOpen={() => router.push({ pathname: "/(tabs)/plan/[id]", params: { id: item.id } })}
              onDuplicate={() => onDuplicate(item)}
              onDelete={() => onDelete(item)}
            />
          )}
        />
      )}
    </Screen>
  );
}

/**
 * Swipe left for Duplicate / Delete. The "…" button exposes the same actions
 * inline for mouse/keyboard users and anyone who misses the swipe.
 */
function ClassRow({
  item,
  studio,
  menuOpen,
  onToggleMenu,
  onOpen,
  onDuplicate,
  onDelete,
}: {
  item: ClassPlan;
  studio?: string;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onOpen: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const c = useColors();
  const ref = useRef<SwipeableMethods>(null);
  const run = (fn: () => void) => () => {
    ref.current?.close();
    fn();
  };

  return (
    <ReanimatedSwipeable
      ref={ref}
      friction={2}
      rightThreshold={48}
      overshootRight={false}
      containerStyle={{ borderRadius: Radius.md, overflow: "hidden" }}
      renderRightActions={() => (
        <View style={styles.actions}>
          <Pressable onPress={run(onDuplicate)} style={[styles.action, { backgroundColor: c.surfaceSelected }]} accessibilityRole="button" accessibilityLabel="Duplicate class">
            <Ionicons name="copy-outline" size={20} color={c.text} />
            <Text variant="small">Duplicate</Text>
          </Pressable>
          <Pressable onPress={run(onDelete)} style={[styles.action, { backgroundColor: c.ink }]} accessibilityRole="button" accessibilityLabel="Delete class">
            <Ionicons name="trash-outline" size={20} color={c.inkText} />
            <Text variant="small" tone="inkText">
              Delete
            </Text>
          </Pressable>
        </View>
      )}
    >
      <Pressable onPress={onOpen} onLongPress={onToggleMenu} delayLongPress={350}>
        {({ pressed }) => (
          <Card style={{ opacity: pressed ? 0.7 : 1 }}>
            <Row style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <Text variant="heading">{item.title}</Text>
                <Spacer size="xs" />
                <Row>
                  <Text variant="small" tone="textSecondary">
                    {item.apparatus === "mat" ? "Mat" : "Reformer"} · {item.length_min} min · {levelLabel(item.level)}
                  </Text>
                  {studio ? (
                    <Text variant="small" tone="textMuted">
                      · {studio}
                    </Text>
                  ) : null}
                </Row>
              </View>
              <Pressable onPress={onToggleMenu} hitSlop={10} accessibilityRole="button" accessibilityLabel="More actions" style={styles.more}>
                <Ionicons name="ellipsis-horizontal" size={20} color={c.textMuted} />
              </Pressable>
            </Row>
            {menuOpen ? (
              <Row style={{ marginTop: Spacing.sm, justifyContent: "flex-end" }}>
                <Button title="Duplicate" kind="secondary" onPress={onDuplicate} style={styles.menuBtn} />
                <Button title="Delete" kind="danger" onPress={onDelete} style={styles.menuBtn} />
              </Row>
            ) : null}
          </Card>
        )}
      </Pressable>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row" },
  action: { width: 88, alignItems: "center", justifyContent: "center", gap: 4 },
  more: { width: 32, height: 32, alignItems: "center", justifyContent: "center", marginRight: -8, marginTop: -4 },
  menuBtn: { minHeight: 36, paddingHorizontal: Spacing.md },
});
