import { springSettingLabel } from "@springnotes/shared";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from "react-native-reanimated";

import { SpringDots } from "@/components/spring-dots";
import { toast } from "@/components/toast";
import { Button, Card, Eyebrow, ExerciseThumb, Row, Rule, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";
import { useAuth } from "@/lib/auth";
import { blockForPattern, targetCountFor } from "@/lib/builder";
import { useAddClassItem, useClasses, useCopyExercise, useDeleteExercise, useExercise, useFetchClassItems, useRestoreExercise, type ClassPlan, type Exercise } from "@/lib/data";

/** Exercise detail: set-up, springs, why, cues, progressions. Edit own rows; copy starters. */
export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { session } = useAuth();
  const ex = useExercise(id);
  const copy = useCopyExercise();
  const remove = useDeleteExercise();
  const restore = useRestoreExercise();
  const [picker, setPicker] = useState(false);

  const e = ex.data;
  const mine = !!e && e.owner_id === session?.user.id;

  async function makeCopy() {
    if (!e) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const created = await copy.mutateAsync(e);
    toast(`Copied ${e.name} to your library`);
    router.replace({ pathname: "/(tabs)/library/[id]", params: { id: created.id } });
  }

  function archive() {
    if (!e) return;
    const snapshot = e;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    const gone = remove.mutateAsync(snapshot.id).catch(() => undefined);
    router.back();
    toast(`Removed ${snapshot.name}`, { action: { label: "Undo", onPress: () => void gone.then(() => restore.mutate(snapshot)) } });
  }

  if (!e) {
    return (
      <Screen>
        <Row style={{ paddingVertical: Spacing.sm }}>
          <Button title="‹ Library" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44 }} />
        </Row>
        <Text tone="textMuted">{ex.isLoading ? "Loading…" : "Not found."}</Text>
      </Screen>
    );
  }

  const setup = [e.bar && `Bar ${e.bar}`, e.headrest && `Headrest ${e.headrest}`, e.straps && `Straps ${e.straps}`].filter(Boolean).join(" · ");

  return (
    <Screen>
      <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
        <Button title="‹ Library" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44 }} />
        {mine ? (
          <Button title="Edit" kind="ghost" onPress={() => router.push({ pathname: "/(tabs)/library/edit", params: { id: e.id } })} style={{ minHeight: 44 }} />
        ) : (
          <Button title="Make my own copy" kind="ghost" onPress={makeCopy} loading={copy.isPending} style={{ minHeight: 44 }} />
        )}
      </Row>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <Eyebrow>
          {e.apparatus === "mat" ? "Mat" : "Reformer"} · {e.level}
          {e.movement_pattern ? ` · ${e.movement_pattern.replace(/_/g, " ")}` : ""}
          {mine ? " · mine" : " · starter"}
        </Eyebrow>
        <Text variant="title" style={{ marginTop: 4 }}>
          {e.name}
        </Text>
        <Spacer size="sm" />
        {e.media_paths?.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm }} style={{ marginBottom: Spacing.md }}>
            {e.media_paths.map((p) => (
              <ExerciseThumb key={p} path={p} size={160} />
            ))}
          </ScrollView>
        ) : null}

        <Rule />
        <Row style={{ paddingVertical: Spacing.md }}>
          <View style={{ flex: 1 }}>
            <Text variant="numeral">{Math.round(e.default_duration_sec / 60)}</Text>
            <Eyebrow>Minutes</Eyebrow>
          </View>
          <View style={{ flex: 2 }}>
            <Row>
              {e.springs ? <SpringDots springs={e.springs} brand="generic" size={14} /> : null}
              <Text variant="bodyStrong">{e.apparatus === "mat" ? "Mat" : e.springs ? springSettingLabel(e.springs) : "No springs"}</Text>
            </Row>
            <Eyebrow style={{ marginTop: 4 }}>Springs</Eyebrow>
          </View>
        </Row>
        <Rule />
        <Spacer />

        <Section title="Set-up" body={[setup, e.setup].filter(Boolean).join("\n")} />
        <Section title="Why" body={e.why} />
        {e.cues.filter(Boolean).length ? (
          <View style={{ marginBottom: Spacing.lg }}>
            <Eyebrow>Cues</Eyebrow>
            {e.cues.filter(Boolean).map((cue, i) => (
              <Text key={i} style={{ marginTop: 6 }}>
                {cue}
              </Text>
            ))}
          </View>
        ) : null}
        <Section title="Progressions" body={e.progressions} />
        <Section title="Regressions" body={e.regressions} />

        {mine ? (
          <>
            <Spacer size="xl" />
            <Button title="Remove from my library" kind="danger" onPress={archive} />
          </>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <Button title="Add to a class…" style={{ flex: 1 }} onPress={() => setPicker(true)} />
      </View>

      {picker ? <ClassPicker exercise={e} onClose={() => setPicker(false)} /> : null}
    </Screen>
  );
}

function Section({ title, body }: { title: string; body: string | null | undefined }) {
  if (!body) return null;
  return (
    <View style={{ marginBottom: Spacing.lg }}>
      <Eyebrow>{title}</Eyebrow>
      <Text style={{ marginTop: 6 }}>{body}</Text>
    </View>
  );
}

/** Bottom panel listing the user's classes (same apparatus first). Tap one to append the exercise. */
function ClassPicker({ exercise, onClose }: { exercise: Exercise; onClose: () => void }) {
  const c = useColors();
  const router = useRouter();
  const classes = useClasses();
  const fetchItems = useFetchClassItems();
  const add = useAddClassItem();
  const list = (classes.data ?? []).filter((k) => k.apparatus === exercise.apparatus);

  async function pick(cls: ClassPlan) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const items = await fetchItems(cls.id).catch(() => []);
    const position = items.length ? Math.max(...items.map((i) => i.position)) + 1 : 0;
    add.mutate({
      class_id: cls.id,
      exercise_id: exercise.id,
      block: blockForPattern(exercise.movement_pattern, items.length, targetCountFor(cls.length_min)),
      position,
      name: exercise.name,
      duration_sec: exercise.default_duration_sec,
      springs: exercise.springs,
      bar: exercise.bar,
      headrest: exercise.headrest,
      straps: exercise.straps,
      cues: exercise.cues,
      note: null,
    });
    onClose();
    toast(`Added to ${cls.title}`, { action: { label: "Open", onPress: () => router.push({ pathname: "/(tabs)/plan/[id]", params: { id: cls.id } }) } });
  }

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View entering={FadeIn.duration(120)} exiting={FadeOut.duration(120)} style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(28,26,23,0.35)" }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" />
      </Animated.View>
      <Animated.View entering={SlideInDown.duration(220)} exiting={SlideOutDown.duration(180)} style={[styles.sheet, { backgroundColor: c.background, borderColor: c.border }]}>
        <View style={[styles.grabber, { backgroundColor: c.border }]} />
        <Eyebrow>Add {exercise.name} to</Eyebrow>
        <Spacer size="sm" />
        {list.length === 0 ? (
          <Card>
            <Text tone="textSecondary">No {exercise.apparatus} classes yet.</Text>
            <Spacer size="sm" />
            <Button title="New class" kind="secondary" onPress={() => { onClose(); router.push("/(tabs)/plan/new"); }} />
          </Card>
        ) : (
          <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={{ gap: Spacing.xs }}>
            {list.map((k) => (
              <Pressable key={k.id} onPress={() => pick(k)} accessibilityRole="button">
                {({ pressed }) => (
                  <Card style={{ paddingVertical: Spacing.sm, opacity: pressed ? 0.6 : 1 }}>
                    <Text variant="bodyStrong">{k.title}</Text>
                    <Text variant="small" tone="textMuted">
                      {k.length_min} min · {k.level}
                    </Text>
                  </Card>
                )}
              </Pressable>
            ))}
          </ScrollView>
        )}
        <Spacer />
        <Button title="Cancel" kind="ghost" onPress={onClose} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", padding: Spacing.md },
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
