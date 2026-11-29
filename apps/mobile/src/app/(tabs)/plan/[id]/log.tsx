import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet } from "react-native";

import { showBanner } from "@/components/banner";
import { Button, Eyebrow, Input, Row, Rule, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Fonts, Radius, Spacing } from "@/constants/theme";
import { formatMoney, monthRange, useClass, useClassLogs, useLogClass, useStudios } from "@/lib/data";
import { sessionDate, useSession, useSetSessionStatus } from "@/lib/schedule";

/**
 * "I taught this." Everything is pre-filled from the class — studio, length,
 * pay — so the big button is the only tap that matters. Headcount and notes
 * are optional and tucked away under "Add a note". With a `sessionId` (from
 * the schedule) the planned session is marked taught instead of a new log.
 */
export default function LogClass() {
  const { id, sessionId } = useLocalSearchParams<{ id: string; sessionId?: string }>();
  const router = useRouter();
  const c = useColors();
  const cls = useClass(id);
  const studios = useStudios();
  const month = useClassLogs(monthRange());
  const log = useLogClass();
  const scheduled = useSession(sessionId);
  const setStatus = useSetSessionStatus();
  const [studioId, setStudioId] = useState<string | null>(null);
  const [headcount, setHeadcount] = useState("");
  const [worked, setWorked] = useState("");
  const [nextTime, setNextTime] = useState("");
  const [notesOpen, setNotesOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chosen = studioId ?? scheduled.data?.studio_id ?? cls.data?.studio_id ?? studios.data?.[0]?.id ?? null;
  const studio = studios.data?.find((s) => s.id === chosen);
  const length = scheduled.data?.length_min ?? cls.data?.length_min ?? 55;
  // A scheduled session carries its own pay (slot override or studio rate at generation).
  const pay = scheduled.data && scheduled.data.studio_id === chosen ? scheduled.data.pay_cents : studio?.pay_rate_cents ?? 0;
  const saving = log.isPending || setStatus.isPending;

  // What this studio will owe once this class is logged (unpaid, this month).
  const owedNow = useMemo(
    () => (month.data ?? []).filter((l) => l.studio_id === chosen && !l.paid_at && l.status === "taught" && l.id !== sessionId).reduce((s, l) => s + l.pay_cents, 0),
    [month.data, chosen, sessionId]
  );

  function leave() {
    // Pop the plan stack back to its root so the sheet is gone, then go Home.
    router.dismissTo("/(tabs)/plan");
    router.navigate("/(tabs)/home");
  }

  async function save() {
    if (!studio) return;
    setError(null);
    try {
      if (sessionId) {
        await setStatus.mutateAsync({
          id: sessionId,
          status: "taught",
          scheduled_at: scheduled.data?.scheduled_at ?? null,
          headcount: headcount ? parseInt(headcount, 10) : null,
          what_worked: worked.trim() || null,
          next_time: nextTime.trim() || null,
        });
      } else {
        await log.mutateAsync({
          class_id: id!,
          studio_id: studio.id,
          taught_at: new Date().toISOString(),
          length_min: length,
          headcount: headcount ? parseInt(headcount, 10) : null,
          pay_cents: pay,
          currency: studio.currency,
          what_worked: worked.trim() || null,
          next_time: nextTime.trim() || null,
        });
      }
      showBanner(`Logged. ${studio.name} now owes you ${formatMoney(owedNow + pay, studio.currency)}.`);
      leave();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const taughtOn = (scheduled.data ? sessionDate(scheduled.data) : new Date()).toLocaleDateString("en-IE", { weekday: "long", day: "numeric", month: "long" });

  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: Spacing.xxl }}>
        <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
          <Eyebrow>{taughtOn}</Eyebrow>
          <Button title="Not now" kind="ghost" onPress={leave} style={{ minHeight: 44 }} />
        </Row>
        <Text variant="title">Log this class</Text>
        <Text tone="textSecondary" style={{ marginTop: 4 }}>
          {cls.data?.title ?? "…"}
          {cls.data && !/\d+\s*min/i.test(cls.data.title) ? ` · ${length} min` : ""}
        </Text>
        <Rule ornament style={{ marginVertical: Spacing.lg }} />

        {studios.data?.length ? (
          <>
            <Eyebrow>Taught at</Eyebrow>
            <Spacer size="xs" />
            {(studios.data.length === 1 || sessionId) && studio ? (
              <Text variant="heading">{studio.name}</Text>
            ) : (
              <Row style={{ flexWrap: "wrap" }}>
                {studios.data.map((s) => {
                  const on = s.id === chosen;
                  return (
                    <Pressable key={s.id} onPress={() => setStudioId(s.id)} accessibilityRole="radio" accessibilityState={{ selected: on }} style={[styles.chip, { backgroundColor: on ? c.ink : "transparent", borderColor: on ? c.ink : c.border }]}>
                      <Text variant="bodyStrong" style={{ color: on ? c.inkText : c.text }}>
                        {s.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </Row>
            )}
            <Spacer size="lg" />

            {studio ? (
              <Row style={{ alignItems: "baseline", gap: Spacing.md }}>
                <Text style={{ fontFamily: Fonts.serif, fontSize: 40, lineHeight: 44, letterSpacing: -0.8 }}>{formatMoney(pay, studio.currency)}</Text>
                <Text tone="textSecondary">
                  for this class{owedNow ? ` · ${formatMoney(owedNow, studio.currency)} already owed` : ""}
                </Text>
              </Row>
            ) : null}
            <Spacer size="xl" />

            <Button title={studio ? `${sessionId ? "Taught" : "Log"} · ${formatMoney(pay, studio.currency)} owed by ${studio.name}` : "Log class"} onPress={save} loading={saving} disabled={!studio} style={{ minHeight: 60 }} />
            {error ? (
              <Text variant="small" tone="danger" style={{ marginTop: Spacing.sm, textAlign: "center" }}>
                {error}
              </Text>
            ) : null}
            <Spacer size="lg" />

            {!notesOpen ? (
              <Pressable onPress={() => setNotesOpen(true)} hitSlop={8} accessibilityRole="button" style={{ alignSelf: "center", paddingVertical: Spacing.sm }}>
                <Text tone="textSecondary" style={{ textDecorationLine: "underline" }}>
                  Add a note
                </Text>
              </Pressable>
            ) : (
              <>
                <Rule style={{ marginBottom: Spacing.lg }} />
                <Eyebrow>How many people?</Eyebrow>
                <Spacer size="xs" />
                <Input keyboardType="number-pad" value={headcount} onChangeText={setHeadcount} placeholder="8" autoFocus />
                <Spacer />
                <Eyebrow>What worked</Eyebrow>
                <Spacer size="xs" />
                <Input multiline value={worked} onChangeText={setWorked} placeholder="Flow felt good, footwork to hundred was smooth" style={{ minHeight: 72, paddingTop: Spacing.sm }} />
                <Spacer />
                <Eyebrow>Next time</Eyebrow>
                <Spacer size="xs" />
                <Input multiline value={nextTime} onChangeText={setNextTime} placeholder="Swap Elephant for Knee Stretches; Sarah needs a lighter spring" style={{ minHeight: 72, paddingTop: Spacing.sm }} />
                <Spacer size="sm" />
                <Text variant="small" tone="textMuted">
                  Notes are saved with the log when you tap the button above.
                </Text>
              </>
            )}
          </>
        ) : (
          <>
            <Text tone="textSecondary">Add the studio you taught at and the pay will be worked out for you.</Text>
            <Spacer />
            <Button title="Add a studio" onPress={() => router.push("/(tabs)/money/studios")} />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: Spacing.md, minHeight: 44, justifyContent: "center", borderRadius: Radius.pill, borderWidth: 1 },
});
