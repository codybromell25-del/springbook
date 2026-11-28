import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Button, Input, Row, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";
import { useCreateClass, useStudios, type Apparatus, type Level } from "@/lib/data";

function Choice<T extends string>({ options, value, onChange }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const c = useColors();
  return (
    <Row style={{ flexWrap: "wrap" }}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable
            key={o.id}
            onPress={() => onChange(o.id)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            style={[styles.chip, { backgroundColor: on ? c.accent : c.surface, borderColor: on ? c.accent : c.border }]}
          >
            <Text variant="bodyStrong" style={{ color: on ? c.accentText : c.text }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </Row>
  );
}

/** Three taps to a class: apparatus, length, level. Title is optional and auto-filled. */
export default function NewClass() {
  const router = useRouter();
  const studios = useStudios();
  const create = useCreateClass();
  const [apparatus, setApparatus] = useState<Apparatus>("reformer");
  const [length, setLength] = useState<45 | 55>(55);
  const [level, setLevel] = useState<Level>("beginner");
  const [studioId, setStudioId] = useState<string | null>(null);
  const [title, setTitle] = useState("");

  const autoTitle = `${apparatus === "mat" ? "Mat" : "Reformer"} ${length} · ${level.charAt(0).toUpperCase() + level.slice(1)}`;

  async function go() {
    const created = await create.mutateAsync({ title: title.trim() || autoTitle, apparatus, level, length_min: length, studio_id: studioId });
    router.replace({ pathname: "/(tabs)/plan/[id]", params: { id: created.id } });
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: Spacing.xxl }} keyboardShouldPersistTaps="handled">
        <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.md }}>
          <Text variant="title">New class</Text>
          <Button title="Cancel" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44 }} />
        </Row>

        <Text variant="small" tone="textSecondary">Apparatus</Text>
        <Spacer size="sm" />
        <Choice options={[{ id: "reformer", label: "Reformer" }, { id: "mat", label: "Mat" }]} value={apparatus} onChange={setApparatus} />
        <Spacer size="lg" />

        <Text variant="small" tone="textSecondary">Length</Text>
        <Spacer size="sm" />
        <Choice
          options={[{ id: "45", label: "45 min" }, { id: "55", label: "55 min" }]}
          value={String(length)}
          onChange={(v) => setLength(v === "45" ? 45 : 55)}
        />
        <Spacer size="lg" />

        <Text variant="small" tone="textSecondary">Level</Text>
        <Spacer size="sm" />
        <Choice
          options={[{ id: "beginner", label: "Beginner" }, { id: "intermediate", label: "Intermediate" }, { id: "advanced", label: "Advanced" }]}
          value={level}
          onChange={setLevel}
        />
        <Spacer size="lg" />

        {studios.data && studios.data.length > 0 ? (
          <>
            <Text variant="small" tone="textSecondary">Studio (optional — sets the spring colours)</Text>
            <Spacer size="sm" />
            <Choice
              options={[{ id: "", label: "None" }, ...studios.data.map((s) => ({ id: s.id, label: s.name }))]}
              value={studioId ?? ""}
              onChange={(v) => setStudioId(v || null)}
            />
            <Spacer size="lg" />
          </>
        ) : null}

        <Text variant="small" tone="textSecondary">Title (optional)</Text>
        <Spacer size="sm" />
        <Input placeholder={autoTitle} value={title} onChangeText={setTitle} returnKeyType="done" />
        <Spacer size="xl" />

        <Button title="Start building" onPress={go} loading={create.isPending} />
        {create.error ? (
          <View style={{ paddingTop: Spacing.sm }}>
            <Text variant="small" tone="danger">{(create.error as Error).message}</Text>
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: Spacing.md, minHeight: 44, justifyContent: "center", borderRadius: Radius.pill, borderWidth: 1 },
});
