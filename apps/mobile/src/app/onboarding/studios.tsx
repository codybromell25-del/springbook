import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { OnboardingStep } from "@/components/onboarding-step";
import { Button, Chip, Eyebrow, Input, Row, Rule, Spacer, Text, useColors } from "@/components/ui";
import { Spacing } from "@/constants/theme";
import { useStudios, useUpsertStudio, type Studio } from "@/lib/data";

type Draft = { name: string; euros: string; brand: Studio["reformer_brand"] };
const BRANDS: { id: Studio["reformer_brand"]; label: string }[] = [
  { id: "balanced_body", label: "Balanced Body" },
  { id: "merrithew", label: "Merrithew" },
  { id: "generic", label: "Other" },
];
const blank = (): Draft => ({ name: "", euros: "", brand: "generic" });

/** Step 2 of 3 — "Where do you teach?" Up to three studios, inline. */
export default function OnboardingStudios() {
  const router = useRouter();
  const c = useColors();
  const existing = useStudios();
  const upsert = useUpsertStudio();
  const [drafts, setDrafts] = useState<Draft[]>([blank()]);
  const [error, setError] = useState<string | null>(null);

  const filled = drafts.filter((d) => d.name.trim());
  const set = (i: number, patch: Partial<Draft>) => setDrafts((ds) => ds.map((d, j) => (j === i ? { ...d, ...patch } : d)));

  async function next() {
    try {
      for (const d of filled) {
        await upsert.mutateAsync({
          name: d.name.trim(),
          pay_rate_cents: Math.round(parseFloat(d.euros.replace(",", ".") || "0") * 100) || 0,
          currency: "EUR",
          reformer_brand: d.brand,
        });
      }
      router.push("/onboarding/timetable");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <OnboardingStep
      step={2}
      title="Where do you teach?"
      body="Name, what they pay you per class, and which reformers they have — so spring colours match the beds."
      onSkip={() => router.push("/onboarding/timetable")}
      skipLabel="Skip for now"
      footer={<Button title={filled.length ? `Continue with ${filled.length} ${filled.length === 1 ? "studio" : "studios"}` : "Skip for now"} onPress={next} loading={upsert.isPending} />}
    >
      {existing.data?.length ? (
        <>
          <Eyebrow>Already added</Eyebrow>
          <Spacer size="xs" />
          {existing.data.map((s) => (
            <Text key={s.id} tone="textSecondary">
              {s.name}
            </Text>
          ))}
          <Rule style={{ marginVertical: Spacing.md }} />
        </>
      ) : null}

      {drafts.map((d, i) => (
        <View key={i} style={[styles.block, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border, paddingTop: Spacing.lg }]}>
          <Row style={{ justifyContent: "space-between" }}>
            <Eyebrow n={`0${i + 1}`}>Studio</Eyebrow>
            {drafts.length > 1 ? (
              <Pressable onPress={() => setDrafts((ds) => ds.filter((_, j) => j !== i))} hitSlop={10}>
                <Text variant="small" tone="textMuted">
                  Remove
                </Text>
              </Pressable>
            ) : null}
          </Row>
          <Spacer size="xs" />
          <Input placeholder="e.g. Studio Nine" value={d.name} onChangeText={(name) => set(i, { name })} autoFocus={i === 0} autoCapitalize="words" />
          <Spacer size="sm" />
          <Row>
            <Text tone="textSecondary" style={{ width: 24, textAlign: "center" }}>
              €
            </Text>
            <Input placeholder="45 per class" keyboardType="decimal-pad" value={d.euros} onChangeText={(euros) => set(i, { euros })} style={{ flex: 1 }} />
          </Row>
          <Spacer size="sm" />
          <Row style={{ flexWrap: "wrap" }}>
            {BRANDS.map((b) => (
              <Chip key={b.id} label={b.label} on={d.brand === b.id} onPress={() => set(i, { brand: b.id })} />
            ))}
          </Row>
        </View>
      ))}

      {drafts.length < 3 ? (
        <Button title="Add another" kind="ghost" onPress={() => setDrafts((ds) => [...ds, blank()])} style={{ alignSelf: "flex-start", paddingHorizontal: 0 }} />
      ) : null}

      {error ? (
        <Text variant="small" tone="danger" style={{ marginTop: Spacing.sm }}>
          {error}
        </Text>
      ) : null}
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  block: { paddingBottom: Spacing.lg },
});
