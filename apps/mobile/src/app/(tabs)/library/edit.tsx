import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { SpringDots } from "@/components/spring-dots";
import { toast } from "@/components/toast";
import { Button, Chip, Eyebrow, ExerciseThumb, Input, Row, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";
import { useAuth } from "@/lib/auth";
import { newId, removeExercisePhoto, uploadExercisePhoto, useExercise, useUpsertExercise, type Apparatus, type Exercise, type Level, type SpringSetting } from "@/lib/data";

const WEIGHTS: { id: keyof SpringSetting; label: string }[] = [
  { id: "very_light", label: "Very light" },
  { id: "light", label: "Light" },
  { id: "medium", label: "Medium" },
  { id: "heavy", label: "Heavy" },
];
const PATTERNS = ["footwork", "abdominals", "spinal_articulation", "hip_work", "arm_work", "back_extension", "lateral_flexion", "rotation", "standing", "balance", "jumping", "stretch", "mobility"];
const LEVELS: Level[] = ["beginner", "intermediate", "advanced"];

/** New or edit one of my exercises. Same chip/stepper patterns as the class-item editor. */
export default function EditExercise() {
  const { id, apparatus } = useLocalSearchParams<{ id?: string; apparatus?: Apparatus }>();
  const { session } = useAuth();
  const existing = useExercise(id);
  if (id && !existing.data) return <Screen />;
  const base: Exercise = existing.data ?? {
    id: newId(),
    owner_id: session?.user.id ?? null,
    source_id: null,
    name: "",
    apparatus: apparatus === "mat" ? "mat" : "reformer",
    level: "beginner",
    movement_pattern: null,
    default_duration_sec: 120,
    springs: apparatus === "mat" ? null : { light: 1 },
    bar: null,
    headrest: null,
    straps: null,
    setup: null,
    why: null,
    cues: [],
    progressions: null,
    regressions: null,
    media_paths: [],
  };
  return <Form key={base.id} base={base} isNew={!id} />;
}

function Form({ base, isNew }: { base: Exercise; isNew: boolean }) {
  const router = useRouter();
  const c = useColors();
  const { session } = useAuth();
  const upsert = useUpsertExercise();
  const [draft, setDraft] = useState<Exercise>(base);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof Exercise>(k: K, v: Exercise[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const springs: SpringSetting = draft.springs ?? {};
  const bump = (w: keyof SpringSetting, d: number) => {
    const next = { ...springs, [w]: Math.max(0, (springs[w] ?? 0) + d) };
    if (!next[w]) delete next[w];
    set("springs", Object.keys(next).length ? next : null);
  };

  async function save() {
    if (!draft.name.trim()) {
      setError("Give it a name.");
      return;
    }
    setError(null);
    const { owner_id: _o, ...row } = draft;
    await upsert.mutateAsync({
      ...row,
      name: draft.name.trim(),
      springs: draft.apparatus === "mat" ? null : draft.springs && Object.keys(draft.springs).length ? draft.springs : null,
      cues: draft.cues.map((x) => x.trim()).filter(Boolean),
    });
    toast(isNew ? `Added ${draft.name.trim()} to your library` : "Saved");
    if (isNew) router.replace({ pathname: "/(tabs)/library/[id]", params: { id: draft.id } });
    else router.back();
  }

  async function addPhoto() {
    if (!session) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError("Photo library access is needed to add a photo.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8, allowsMultipleSelection: false });
    if (res.canceled || !res.assets[0]) return;
    setUploading(true);
    try {
      const path = await uploadExercisePhoto(session.user.id, draft.id, res.assets[0].uri);
      const media_paths = [...draft.media_paths, path];
      setDraft((d) => ({ ...d, media_paths }));
      // Persist immediately so the storage object is never orphaned (new rows save the name later).
      if (!isNew) upsert.mutate({ id: draft.id, name: draft.name, apparatus: draft.apparatus, media_paths });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  function removePhoto(path: string) {
    const media_paths = draft.media_paths.filter((p) => p !== path);
    setDraft((d) => ({ ...d, media_paths }));
    if (!isNew) upsert.mutate({ id: draft.id, name: draft.name, apparatus: draft.apparatus, media_paths });
    toast("Photo removed", {
      action: {
        label: "Undo",
        onPress: () => {
          const restored = [...media_paths, path];
          setDraft((d) => ({ ...d, media_paths: restored }));
          if (!isNew) upsert.mutate({ id: draft.id, name: draft.name, apparatus: draft.apparatus, media_paths: restored });
        },
      },
      duration: 6000,
    });
    // Storage object is deleted once the undo window closes.
    setTimeout(() => {
      removeExercisePhoto(path).catch(() => {});
    }, 6500);
  }

  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: Spacing.xxl }}>
        <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
          <Button title="Cancel" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44 }} />
          <Button title="Save" onPress={save} loading={upsert.isPending} style={{ minHeight: 44 }} />
        </Row>
        <Eyebrow>{isNew ? "New exercise" : "Edit exercise"}</Eyebrow>
        <Spacer size="xs" />
        <Input placeholder="Name" value={draft.name} onChangeText={(name) => set("name", name)} style={{ fontSize: 20, fontWeight: "600" }} autoFocus={isNew} />
        {error ? (
          <Text variant="small" tone="danger" style={{ marginTop: 6 }}>
            {error}
          </Text>
        ) : null}
        <Spacer />

        <Eyebrow>Photos</Eyebrow>
        <Spacer size="xs" />
        <Row style={{ flexWrap: "wrap" }}>
          {draft.media_paths.map((p) => (
            <Pressable key={p} onLongPress={() => removePhoto(p)} delayLongPress={350} accessibilityLabel="Hold to remove photo">
              <ExerciseThumb path={p} size={72} />
            </Pressable>
          ))}
          <Button title={uploading ? "Uploading…" : "+ Photo"} kind="secondary" onPress={addPhoto} loading={uploading} style={{ minHeight: 72, width: 96 }} />
        </Row>
        {draft.media_paths.length ? (
          <Text variant="small" tone="textMuted" style={{ marginTop: 4 }}>
            Hold a photo to remove it.
          </Text>
        ) : null}
        <Spacer />

        <Eyebrow>Apparatus</Eyebrow>
        <Spacer size="xs" />
        <Row>
          <Chip label="Reformer" on={draft.apparatus === "reformer"} onPress={() => set("apparatus", "reformer")} />
          <Chip label="Mat" on={draft.apparatus === "mat"} onPress={() => set("apparatus", "mat")} />
        </Row>
        <Spacer />

        <Eyebrow>Level</Eyebrow>
        <Spacer size="xs" />
        <Row>
          {LEVELS.map((l) => (
            <Chip key={l} label={l.charAt(0).toUpperCase() + l.slice(1)} on={draft.level === l} onPress={() => set("level", l)} />
          ))}
        </Row>
        <Spacer />

        <Eyebrow>Movement pattern</Eyebrow>
        <Spacer size="xs" />
        <Row style={{ flexWrap: "wrap" }}>
          {PATTERNS.map((p) => (
            <Chip key={p} label={p.replace(/_/g, " ")} on={draft.movement_pattern === p} onPress={() => set("movement_pattern", draft.movement_pattern === p ? null : p)} />
          ))}
        </Row>
        <Spacer />

        <Eyebrow>Default time</Eyebrow>
        <Spacer size="xs" />
        <Row style={{ flexWrap: "wrap" }}>
          {[1, 2, 3, 4, 5].map((m) => {
            const on = draft.default_duration_sec === m * 60;
            return (
              <Pressable key={m} onPress={() => set("default_duration_sec", m * 60)} style={[styles.chip, { backgroundColor: on ? c.accent : c.surface }]}>
                <Text variant="bodyStrong" style={{ color: on ? c.accentText : c.text }}>
                  {m} min
                </Text>
              </Pressable>
            );
          })}
        </Row>
        <Spacer />

        {draft.apparatus === "reformer" ? (
          <>
            <Row style={{ justifyContent: "space-between" }}>
              <Eyebrow>Springs</Eyebrow>
              <SpringDots springs={springs} brand="generic" size={14} />
            </Row>
            <Spacer size="xs" />
            {WEIGHTS.map((w) => (
              <Row key={w.id} style={[styles.springRow, { borderBottomColor: c.border }]}>
                <Text style={{ flex: 1 }}>{w.label}</Text>
                <Button title="−" kind="secondary" onPress={() => bump(w.id, -1)} style={styles.stepper} />
                <Text variant="bodyStrong" style={{ width: 24, textAlign: "center" }}>
                  {springs[w.id] ?? 0}
                </Text>
                <Button title="+" kind="secondary" onPress={() => bump(w.id, +1)} style={styles.stepper} />
              </Row>
            ))}
            <Spacer />
            <Row>
              <Input placeholder="Bar" value={draft.bar ?? ""} onChangeText={(v) => set("bar", v || null)} style={styles.third} />
              <Input placeholder="Headrest" value={draft.headrest ?? ""} onChangeText={(v) => set("headrest", v || null)} style={styles.third} />
              <Input placeholder="Straps" value={draft.straps ?? ""} onChangeText={(v) => set("straps", v || null)} style={styles.third} />
            </Row>
            <Spacer />
          </>
        ) : null}

        <Field label="Set-up" value={draft.setup} onChange={(v) => set("setup", v)} />
        <Field label="Why" value={draft.why} onChange={(v) => set("why", v)} />
        <Eyebrow>Cues (one per line)</Eyebrow>
        <Spacer size="xs" />
        <Input multiline value={draft.cues.join("\n")} onChangeText={(t) => set("cues", t.split("\n"))} style={{ minHeight: 100, paddingTop: Spacing.sm }} />
        <Spacer />
        <Field label="Progressions" value={draft.progressions} onChange={(v) => set("progressions", v)} />
        <Field label="Regressions" value={draft.regressions} onChange={(v) => set("regressions", v)} />
        <Spacer size="xl" />
        <Button title={isNew ? "Add to library" : "Save"} onPress={save} loading={upsert.isPending} />
      </ScrollView>
    </Screen>
  );
}

function Field({ label, value, onChange }: { label: string; value: string | null; onChange: (v: string | null) => void }) {
  return (
    <View style={{ marginBottom: Spacing.md }}>
      <Eyebrow>{label}</Eyebrow>
      <Spacer size="xs" />
      <Input multiline value={value ?? ""} onChangeText={(t) => onChange(t || null)} style={{ minHeight: 72, paddingTop: Spacing.sm }} />
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: Spacing.md, minHeight: 44, justifyContent: "center", borderRadius: Radius.pill },
  springRow: { paddingVertical: Spacing.xs, borderBottomWidth: StyleSheet.hairlineWidth },
  stepper: { minHeight: 40, width: 44, paddingHorizontal: 0 },
  third: { flex: 1, minWidth: 0 },
});
