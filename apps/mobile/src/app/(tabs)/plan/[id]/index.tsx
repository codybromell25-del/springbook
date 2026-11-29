import Ionicons from "@expo/vector-icons/Ionicons";
import { countSpringChanges, springSettingLabel } from "@springnotes/shared";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown, useAnimatedRef, useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import Sortable, { type SortableGridRenderItem } from "react-native-sortables";

import { ClassItemRow } from "@/components/class-item-row";
import { SpringDots } from "@/components/spring-dots";
import { toast } from "@/components/toast";
import { Button, Card, Eyebrow, Row, Rule, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";
import { BLOCK_LABEL, startsBlockRun, tidySprings } from "@/lib/builder";
import {
  useClass,
  useClassItems,
  useDeleteClass,
  useReorderClassItems,
  useRestoreClass,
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
  const restore = useRestoreClass();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const [peek, setPeek] = useState<ClassItem | null>(null);

  const brand = studios.data?.find((s) => s.id === cls.data?.studio_id)?.reformer_brand ?? "generic";
  const list = useMemo(() => items.data ?? [], [items.data]);

  const totalSec = list.reduce((s, i) => s + i.duration_sec, 0);
  const springChanges = countSpringChanges(list.map((i) => i.springs));
  const targetSec = (cls.data?.length_min ?? 55) * 60;
  const over = totalSec - targetSec;
  const tidied = useMemo(() => tidySprings(list), [list]);
  const canTidy = tidied !== list;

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
    ({ item, index }) => (
      <ClassItemRow
        item={item}
        brand={brand}
        springChange={!!changeAt[item.id]}
        blockHeader={startsBlockRun(list, index) ? BLOCK_LABEL[item.block] : undefined}
        onPress={() => router.push({ pathname: "/(tabs)/plan/[id]/item", params: { id: id!, itemId: item.id } })}
        onLongPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setPeek(item);
        }}
      />
    ),
    [brand, changeAt, id, list, router]
  );

  function deleteClass() {
    if (!cls.data) return;
    const snapshot = { cls: cls.data, items: list };
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    const gone = remove.mutateAsync(snapshot.cls.id).catch(() => undefined);
    router.back();
    toast(`Deleted ${snapshot.cls.title}`, { action: { label: "Undo", onPress: () => void gone.then(() => restore.mutate(snapshot)) } });
  }

  function tidy() {
    if (!canTidy) return;
    const before = springChanges;
    const after = countSpringChanges(tidied.map((i) => i.springs));
    const prevIds = list.map((i) => i.id);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const done = reorder.mutateAsync({ class_id: id!, ids: tidied.map((i) => i.id) }).catch(() => undefined);
    toast(`Spring changes ${before} → ${after}`, { action: { label: "Undo", onPress: () => void done.then(() => reorder.mutate({ class_id: id!, ids: prevIds })) } });
  }

  return (
    <Screen padded={false}>
      <Row style={{ justifyContent: "space-between", paddingHorizontal: Spacing.sm, paddingVertical: Spacing.sm }}>
        <Button title="‹ Classes" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44 }} />
        <Row>
          <Button title="Card" kind="ghost" onPress={() => router.push({ pathname: "/(tabs)/plan/[id]/card", params: { id: id! } })} style={{ minHeight: 44 }} />
          <Button title="Delete" kind="danger" onPress={deleteClass} style={{ minHeight: 44 }} />
        </Row>
      </Row>

      <Animated.ScrollView ref={scrollRef} contentContainerStyle={{ paddingHorizontal: Spacing.md, paddingBottom: 120 }}>
        <Text variant="title">{cls.data?.title ?? "…"}</Text>
        <Text variant="small" tone="textSecondary">
          {cls.data?.apparatus === "mat" ? "Mat" : "Reformer"} · {cls.data?.length_min} min · {cls.data?.level}
        </Text>
        <Spacer size="sm" />

        <Rule />
        <Row style={{ paddingVertical: Spacing.md }}>
          <View style={{ flex: 1 }}>
            <Text variant="numeral" tone={over > 120 ? "danger" : "text"}>
              {Math.round(totalSec / 60)}
              <Text variant="small" tone="textMuted"> / {cls.data?.length_min}</Text>
            </Text>
            <Eyebrow>Minutes</Eyebrow>
          </View>
          <View style={{ flex: 1 }}>
            <PulseNumeral value={springChanges} tone={springChanges > 6 ? "accent" : "text"} />
            <Eyebrow>Spring changes</Eyebrow>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="numeral">{list.length}</Text>
            <Eyebrow>Exercises</Eyebrow>
          </View>
        </Row>
        {cls.data?.apparatus === "reformer" && list.length > 2 ? (
          <Row style={{ paddingBottom: Spacing.md, justifyContent: "flex-end" }}>
            <Button
              title={canTidy ? `Tidy springs → ${countSpringChanges(tidied.map((i) => i.springs))}` : "Springs are tidy"}
              kind="secondary"
              disabled={!canTidy}
              onPress={tidy}
              style={{ minHeight: 38 }}
            />
          </Row>
        ) : null}
        <Rule />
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
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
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

      {peek ? <PeekSheet item={peek} brand={brand} onClose={() => setPeek(null)} onEdit={() => { setPeek(null); router.push({ pathname: "/(tabs)/plan/[id]/item", params: { id: id!, itemId: peek.id } }); }} /> : null}
    </Screen>
  );
}

/** Serif numeral that pulses briefly whenever its value changes. */
function PulseNumeral({ value, tone }: { value: number; tone: "accent" | "text" }) {
  const scale = useSharedValue(1);
  const prev = useRef(value);
  useEffect(() => {
    if (prev.current !== value) {
      prev.current = value;
      scale.value = withSequence(withTiming(1.22, { duration: 140 }), withTiming(1, { duration: 260 }));
    }
  }, [value, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={[{ alignSelf: "flex-start", transformOrigin: "left center" }, style]}>
      <Text variant="numeral" tone={tone}>
        {value}
      </Text>
    </Animated.View>
  );
}

/** Long-press peek: set-up, springs, cues. Tap outside to close. */
function PeekSheet({ item, brand, onClose, onEdit }: { item: ClassItem; brand: "balanced_body" | "merrithew" | "generic"; onClose: () => void; onEdit: () => void }) {
  const c = useColors();
  const setup = [item.bar && `Bar ${item.bar}`, item.headrest && `Headrest ${item.headrest}`, item.straps && `Straps ${item.straps}`].filter(Boolean).join(" · ");
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View entering={FadeIn.duration(120)} exiting={FadeOut.duration(120)} style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(28,26,23,0.35)" }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" />
      </Animated.View>
      <Animated.View entering={SlideInDown.duration(220)} exiting={SlideOutDown.duration(180)} style={[styles.sheet, { backgroundColor: c.background, borderColor: c.border }]}>
        <View style={[styles.grabber, { backgroundColor: c.border }]} />
        <Eyebrow>{BLOCK_LABEL[item.block] || "Exercise"}</Eyebrow>
        <Text variant="heading" style={{ marginTop: 4 }}>
          {item.name}
        </Text>
        <Row style={{ marginTop: Spacing.sm }}>
          {item.springs ? <SpringDots springs={item.springs} brand={brand} size={14} /> : null}
          <Text tone="textSecondary">{item.springs ? springSettingLabel(item.springs) : "No springs"}</Text>
          <Text tone="textMuted">· {Math.round(item.duration_sec / 60)} min</Text>
        </Row>
        {setup ? (
          <>
            <Spacer size="sm" />
            <Eyebrow>Set-up</Eyebrow>
            <Text style={{ marginTop: 2 }}>{setup}</Text>
          </>
        ) : null}
        {item.cues.filter(Boolean).length ? (
          <>
            <Spacer size="sm" />
            <Eyebrow>Cues</Eyebrow>
            {item.cues.filter(Boolean).map((cue, i) => (
              <Text key={i} tone="textSecondary" style={{ marginTop: 2 }}>
                {cue}
              </Text>
            ))}
          </>
        ) : null}
        {item.note ? (
          <>
            <Spacer size="sm" />
            <Eyebrow>Note</Eyebrow>
            <Text style={{ marginTop: 2 }}>{item.note}</Text>
          </>
        ) : null}
        <Spacer />
        <Row>
          <Button title="Edit" kind="secondary" onPress={onEdit} style={{ flex: 1, minHeight: 44 }} />
          <Button title="Close" kind="ghost" onPress={onClose} style={{ flex: 1, minHeight: 44 }} />
        </Row>
      </Animated.View>
    </View>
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
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  grabber: { alignSelf: "center", width: 36, height: 4, borderRadius: 2, marginBottom: Spacing.md },
});
