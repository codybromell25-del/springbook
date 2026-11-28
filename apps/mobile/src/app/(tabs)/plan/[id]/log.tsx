import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet } from "react-native";

import { Button, Input, Row, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";
import { formatMoney, useClass, useLogClass, useStudios } from "@/lib/data";

/**
 * "I taught this." One sheet: confirm studio (prefilled), optional headcount
 * and notes. Money accrues automatically from the studio's pay rate.
 */
export default function LogClass() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const c = useColors();
  const cls = useClass(id);
  const studios = useStudios();
  const log = useLogClass();
  const [studioId, setStudioId] = useState<string | null>(null);
  const [headcount, setHeadcount] = useState("");
  const [worked, setWorked] = useState("");
  const [nextTime, setNextTime] = useState("");

  const chosen = studioId ?? cls.data?.studio_id ?? studios.data?.[0]?.id ?? null;
  const studio = studios.data?.find((s) => s.id === chosen);

  async function save() {
    if (!studio) return;
    await log.mutateAsync({
      class_id: id!,
      studio_id: studio.id,
      taught_at: new Date().toISOString(),
      length_min: cls.data?.length_min ?? 55,
      headcount: headcount ? parseInt(headcount, 10) : null,
      pay_cents: studio.pay_rate_cents,
      currency: studio.currency,
      what_worked: worked.trim() || null,
      next_time: nextTime.trim() || null,
    });
    router.dismissTo("/(tabs)/plan");
  }

  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: Spacing.xxl }}>
        <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
          <Button title="Skip" kind="ghost" onPress={() => router.dismissTo("/(tabs)/plan")} style={{ minHeight: 44 }} />
        </Row>
        <Text variant="title">Log this class</Text>
        <Text tone="textSecondary">{cls.data?.title}</Text>
        <Spacer size="lg" />

        <Text variant="small" tone="textSecondary">Studio</Text>
        <Spacer size="xs" />
        {studios.data?.length ? (
          <Row style={{ flexWrap: "wrap" }}>
            {studios.data.map((s) => {
              const on = s.id === chosen;
              return (
                <Pressable key={s.id} onPress={() => setStudioId(s.id)} style={[styles.chip, { backgroundColor: on ? c.accent : c.surface }]}>
                  <Text variant="bodyStrong" style={{ color: on ? c.accentText : c.text }}>
                    {s.name}
                  </Text>
                </Pressable>
              );
            })}
          </Row>
        ) : (
          <Button title="Add a studio first" kind="secondary" onPress={() => router.push("/(tabs)/money/studios")} />
        )}
        <Spacer />

        <Text variant="small" tone="textSecondary">How many people? (optional)</Text>
        <Spacer size="xs" />
        <Input keyboardType="number-pad" value={headcount} onChangeText={setHeadcount} placeholder="8" />
        <Spacer />

        <Text variant="small" tone="textSecondary">What worked</Text>
        <Spacer size="xs" />
        <Input multiline value={worked} onChangeText={setWorked} placeholder="Flow felt good, footwork to hundred was smooth" style={{ minHeight: 72, paddingTop: Spacing.sm }} />
        <Spacer />

        <Text variant="small" tone="textSecondary">Next time</Text>
        <Spacer size="xs" />
        <Input multiline value={nextTime} onChangeText={setNextTime} placeholder="Swap Elephant for Knee Stretches; Sarah needs a lighter spring on footwork" style={{ minHeight: 72, paddingTop: Spacing.sm }} />
        <Spacer size="xl" />

        <Button
          title={studio ? `Log · ${formatMoney(studio.pay_rate_cents, studio.currency)} owed by ${studio.name}` : "Log class"}
          onPress={save}
          loading={log.isPending}
          disabled={!studio}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: Spacing.md, minHeight: 44, justifyContent: "center", borderRadius: Radius.pill },
});
