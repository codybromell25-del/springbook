import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { Button, Chip, Eyebrow, Input, Row, Screen, Spacer, Text } from "@/components/ui";
import { Spacing } from "@/constants/theme";
import { useCreateClass, useStudios, type Apparatus, type Level } from "@/lib/data";

function Choice<T extends string>({ options, value, onChange }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <Row style={{ flexWrap: "wrap" }}>
      {options.map((o) => (
        <Chip key={o.id} label={o.label} on={o.id === value} onPress={() => onChange(o.id)} />
      ))}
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
        <Row style={{ justifyContent: "space-between", alignItems: "flex-end", paddingTop: Spacing.sm, paddingBottom: Spacing.md }}>
          <View>
            <Eyebrow>Plan</Eyebrow>
            <Text variant="title">New class</Text>
          </View>
          <Button title="Cancel" kind="ghost" onPress={() => router.back()} style={{ minHeight: 40 }} />
        </Row>

        <Eyebrow>Apparatus</Eyebrow>
        <Spacer size="sm" />
        <Choice options={[{ id: "reformer", label: "Reformer" }, { id: "mat", label: "Mat" }]} value={apparatus} onChange={setApparatus} />
        <Spacer size="lg" />

        <Eyebrow>Length</Eyebrow>
        <Spacer size="sm" />
        <Choice
          options={[{ id: "45", label: "45 min" }, { id: "55", label: "55 min" }]}
          value={String(length)}
          onChange={(v) => setLength(v === "45" ? 45 : 55)}
        />
        <Spacer size="lg" />

        <Eyebrow>Level</Eyebrow>
        <Spacer size="sm" />
        <Choice
          options={[{ id: "beginner", label: "Beginner" }, { id: "intermediate", label: "Intermediate" }, { id: "advanced", label: "Advanced" }]}
          value={level}
          onChange={setLevel}
        />
        <Spacer size="lg" />

        {studios.data && studios.data.length > 0 ? (
          <>
            <Eyebrow>Studio (optional — sets the spring colours)</Eyebrow>
            <Spacer size="sm" />
            <Choice
              options={[{ id: "", label: "None" }, ...studios.data.map((s) => ({ id: s.id, label: s.name }))]}
              value={studioId ?? ""}
              onChange={(v) => setStudioId(v || null)}
            />
            <Spacer size="lg" />
          </>
        ) : null}

        <Eyebrow>Title (optional)</Eyebrow>
        <Spacer size="sm" />
        <Input placeholder={autoTitle} value={title} onChangeText={setTitle} returnKeyType="done" />
        <Spacer size="xl" />

        <Button title="Start building" kind="accent" onPress={go} loading={create.isPending} />
        {create.error ? (
          <View style={{ paddingTop: Spacing.sm }}>
            <Text variant="small" tone="danger">{(create.error as Error).message}</Text>
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

