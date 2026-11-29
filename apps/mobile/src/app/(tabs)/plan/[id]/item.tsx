import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import * as Haptics from "expo-haptics";
import { Pressable, ScrollView, StyleSheet } from "react-native";

import { SpringDots } from "@/components/spring-dots";
import { toast } from "@/components/toast";
import { Button, Input, Row, Screen, Spacer, Text, useColors, Eyebrow } from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";
import { useAddClassItem, useClass, useClassItems, useDeleteClassItem, useStudios, useUpdateClassItem, type ClassItem, type SpringSetting } from "@/lib/data";

const WEIGHTS: { id: keyof SpringSetting; label: string }[] = [
  { id: "very_light", label: "Very light" },
  { id: "light", label: "Light" },
  { id: "medium", label: "Medium" },
  { id: "heavy", label: "Heavy" },
];
const BLOCKS: { id: ClassItem["block"]; label: string }[] = [
  { id: "warm_up", label: "Warm-up" },
  { id: "centre", label: "Centre" },
  { id: "standing", label: "Standing" },
  { id: "finish", label: "Finish" },
  { id: "custom", label: "—" },
];

/** Edit one exercise inside a class: time, springs, set-up, cues, note. */
export default function EditItem() {
  const { id, itemId } = useLocalSearchParams<{ id: string; itemId: string }>();
  const cls = useClass(id);
  const items = useClassItems(id);
  const studios = useStudios();
  const item = items.data?.find((i) => i.id === itemId);
  const brand = studios.data?.find((s) => s.id === cls.data?.studio_id)?.reformer_brand ?? "generic";

  if (!item) return <Screen />;
  return <EditItemForm key={item.id} item={item} classId={id!} apparatus={cls.data?.apparatus ?? "reformer"} brand={brand} />;
}

function EditItemForm({
  item,
  classId,
  apparatus,
  brand,
}: {
  item: ClassItem;
  classId: string;
  apparatus: "mat" | "reformer";
  brand: "balanced_body" | "merrithew" | "generic";
}) {
  const router = useRouter();
  const c = useColors();
  const update = useUpdateClassItem();
  const remove = useDeleteClassItem();
  const readd = useAddClassItem();
  const [draft, setDraft] = useState<ClassItem>(item);
  const id = classId;
  const itemId = item.id;
  const cls = { data: { apparatus } };

  const springs: SpringSetting = draft.springs ?? {};
  const bump = (w: keyof SpringSetting, d: number) => {
    const next = { ...springs, [w]: Math.max(0, (springs[w] ?? 0) + d) };
    if (!next[w]) delete next[w];
    setDraft({ ...draft, springs: Object.keys(next).length ? next : cls.data?.apparatus === "mat" ? null : {} });
  };

  async function save() {
    await update.mutateAsync({
      id: draft.id,
      class_id: id!,
      name: draft.name,
      duration_sec: draft.duration_sec,
      springs: draft.springs && Object.keys(draft.springs).length ? draft.springs : null,
      bar: draft.bar,
      headrest: draft.headrest,
      straps: draft.straps,
      cues: draft.cues,
      note: draft.note,
      block: draft.block,
    });
    router.back();
  }

  /** Remove immediately; the toast's Undo re-inserts the same row (same id and position). */
  function removeNow() {
    const snapshot = item;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    // Undo waits for the delete to settle so the re-insert can't race it (409 on the same id).
    const gone = remove.mutateAsync({ id: itemId, class_id: id }).catch(() => undefined);
    router.back();
    toast(`Removed ${snapshot.name}`, { action: { label: "Undo", onPress: () => void gone.then(() => readd.mutate(snapshot)) } });
  }

  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: Spacing.xxl }}>
        <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
          <Button title="Cancel" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44 }} />
          <Button title="Save" onPress={save} loading={update.isPending} style={{ minHeight: 44 }} />
        </Row>

        <Input value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} style={{ fontSize: 20, fontWeight: "600" }} />
        <Spacer />

        <Eyebrow>Time</Eyebrow>
        <Spacer size="xs" />
        <Row style={{ flexWrap: "wrap" }}>
          {[1, 2, 3, 4, 5].map((m) => {
            const on = draft.duration_sec === m * 60;
            return (
              <Pressable key={m} onPress={() => setDraft({ ...draft, duration_sec: m * 60 })} style={[styles.chip, { backgroundColor: on ? c.accent : c.surface }]}>
                <Text variant="bodyStrong" style={{ color: on ? c.accentText : c.text }}>{m} min</Text>
              </Pressable>
            );
          })}
        </Row>
        <Spacer />

        {cls.data?.apparatus === "reformer" ? (
          <>
            <Row style={{ justifyContent: "space-between" }}>
              <Eyebrow>Springs</Eyebrow>
              <SpringDots springs={springs} brand={brand} size={14} />
            </Row>
            <Spacer size="xs" />
            {WEIGHTS.map((w) => (
              <Row key={w.id} style={[styles.springRow, { borderBottomColor: c.border }]}>
                <Text style={{ flex: 1 }}>{w.label}</Text>
                <Button title="−" kind="secondary" onPress={() => bump(w.id, -1)} style={styles.stepper} />
                <Text variant="bodyStrong" style={{ width: 24, textAlign: "center" }}>{springs[w.id] ?? 0}</Text>
                <Button title="+" kind="secondary" onPress={() => bump(w.id, +1)} style={styles.stepper} />
              </Row>
            ))}
            <Spacer />
            <Row>
              <Input placeholder="Bar" value={draft.bar ?? ""} onChangeText={(bar) => setDraft({ ...draft, bar })} style={styles.third} />
              <Input placeholder="Headrest" value={draft.headrest ?? ""} onChangeText={(headrest) => setDraft({ ...draft, headrest })} style={styles.third} />
              <Input placeholder="Straps" value={draft.straps ?? ""} onChangeText={(straps) => setDraft({ ...draft, straps })} style={styles.third} />
            </Row>
            <Spacer />
          </>
        ) : null}

        <Eyebrow>Block</Eyebrow>
        <Spacer size="xs" />
        <Row style={{ flexWrap: "wrap" }}>
          {BLOCKS.map((b) => {
            const on = draft.block === b.id;
            return (
              <Pressable key={b.id} onPress={() => setDraft({ ...draft, block: b.id })} style={[styles.chip, { backgroundColor: on ? c.accent : c.surface }]}>
                <Text variant="bodyStrong" style={{ color: on ? c.accentText : c.text }}>{b.label}</Text>
              </Pressable>
            );
          })}
        </Row>
        <Spacer />

        <Eyebrow>Cues (one per line)</Eyebrow>
        <Spacer size="xs" />
        <Input
          multiline
          value={draft.cues.join("\n")}
          onChangeText={(t) => setDraft({ ...draft, cues: t.split("\n") })}
          style={{ minHeight: 100, paddingTop: Spacing.sm }}
        />
        <Spacer />

        <Eyebrow>Note for this class</Eyebrow>
        <Spacer size="xs" />
        <Input multiline value={draft.note ?? ""} onChangeText={(note) => setDraft({ ...draft, note })} style={{ minHeight: 72, paddingTop: Spacing.sm }} />
        <Spacer size="xl" />

        <Button title="Remove from class" kind="danger" onPress={removeNow} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: Spacing.md, minHeight: 44, justifyContent: "center", borderRadius: Radius.pill },
  springRow: { paddingVertical: Spacing.xs, borderBottomWidth: StyleSheet.hairlineWidth },
  stepper: { minHeight: 40, width: 44, paddingHorizontal: 0 },
  third: { flex: 1, minWidth: 0 },
});
