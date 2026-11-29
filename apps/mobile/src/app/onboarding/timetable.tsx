import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { OnboardingStep } from "@/components/onboarding-step";
import { Button, Chip, Eyebrow, Row, Rule, Spacer, Text, useColors } from "@/components/ui";
import { Fonts, Radius, Spacing } from "@/constants/theme";
import { useStudios } from "@/lib/data";
import { WEEKDAYS_LONG, WEEKDAYS_SHORT, WEEK_ORDER, dateKey, useEnsureSessions, useSlots, useUpsertSlot } from "@/lib/schedule";

const TIMES = ["07:00", "08:00", "09:00", "09:30", "10:00", "12:00", "13:00", "17:00", "17:30", "18:00", "18:30", "19:00", "19:30", "20:00"];

type Draft = { studioId: string; weekday: number; time: string };

/**
 * Step 2b — "When do you teach?" Pick a studio, tap a weekday, tap times.
 * Each tap adds a weekly class. Finish generates the first six weeks of sessions.
 */
export default function OnboardingTimetable() {
  const router = useRouter();
  const c = useColors();
  const studios = useStudios();
  const existing = useSlots();
  const upsert = useUpsertSlot();
  const regenerate = useEnsureSessions();
  const [studioId, setStudioId] = useState<string | null>(null);
  const [weekday, setWeekday] = useState<number>(1);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // No studios → nothing to schedule; move straight on.
  useEffect(() => {
    if (studios.data && studios.data.length === 0) router.replace("/onboarding/class");
  }, [studios.data, router]);

  const studio = studios.data?.find((s) => s.id === (studioId ?? studios.data?.[0]?.id));
  const taken = useMemo(() => new Set((existing.data ?? []).map((s) => `${s.studio_id}|${s.weekday}|${s.start_time.slice(0, 5)}`)), [existing.data]);
  const key = (d: Draft) => `${d.studioId}|${d.weekday}|${d.time}`;
  const has = (d: Draft) => taken.has(key(d)) || drafts.some((x) => key(x) === key(d));

  function toggle(time: string) {
    if (!studio) return;
    const d = { studioId: studio.id, weekday, time };
    if (taken.has(key(d))) return;
    setDrafts((ds) => (ds.some((x) => key(x) === key(d)) ? ds.filter((x) => key(x) !== key(d)) : [...ds, d]));
  }

  async function next() {
    setError(null);
    setSaving(true);
    try {
      for (const d of drafts) {
        await upsert.mutateAsync({ studio_id: d.studioId, weekday: d.weekday, start_time: `${d.time}:00`, length_min: 55, apparatus: "reformer", title: null, default_class_id: null, pay_cents: null, starts_on: dateKey(new Date()) });
      }
      await regenerate();
      router.push("/onboarding/class");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const perDay = (d: number) => drafts.filter((x) => x.weekday === d).length + (existing.data ?? []).filter((x) => x.weekday === d).length;
  const total = drafts.length;

  return (
    <OnboardingStep
      step={2}
      title="When do you teach?"
      body="Tap a day, then the times you teach. Each one becomes a weekly class — Home will always know what's next and Money what to expect."
      onSkip={() => router.push("/onboarding/class")}
      skipLabel="Skip for now"
      footer={<Button title={total ? `Continue with ${total} weekly ${total === 1 ? "class" : "classes"}` : "Skip for now"} onPress={total ? next : () => router.push("/onboarding/class")} loading={saving} />}
    >
      {studios.data && studios.data.length > 1 ? (
        <>
          <Eyebrow>Studio</Eyebrow>
          <Spacer size="xs" />
          <Row style={{ flexWrap: "wrap", gap: 6 }}>
            {studios.data.map((s) => (
              <Chip key={s.id} label={s.name} on={s.id === studio?.id} onPress={() => setStudioId(s.id)} />
            ))}
          </Row>
          <Spacer size="lg" />
        </>
      ) : studio ? (
        <>
          <Eyebrow>{studio.name}</Eyebrow>
          <Spacer size="lg" />
        </>
      ) : null}

      <Row style={{ justifyContent: "space-between", gap: 2 }}>
        {WEEK_ORDER.map((d) => {
          const on = weekday === d;
          const n = perDay(d);
          return (
            <Pressable key={d} onPress={() => setWeekday(d)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={WEEKDAYS_LONG[d]} style={[styles.day, { backgroundColor: on ? c.ink : "transparent", borderColor: on ? c.ink : c.border }]}>
              <Text variant="small" style={{ fontSize: 11, letterSpacing: 0.6, textTransform: "uppercase", color: on ? c.inkText : c.textSecondary }}>
                {WEEKDAYS_SHORT[d]}
              </Text>
              <Text style={{ fontFamily: Fonts.serif, fontSize: 18, color: on ? c.inkText : n ? c.text : c.textMuted }}>{n || "·"}</Text>
            </Pressable>
          );
        })}
      </Row>
      <Spacer size="lg" />

      <Eyebrow>{WEEKDAYS_LONG[weekday]} times</Eyebrow>
      <Spacer size="xs" />
      <Row style={{ flexWrap: "wrap", gap: 6 }}>
        {TIMES.map((t) => (
          <Chip key={t} label={t} on={!!studio && has({ studioId: studio.id, weekday, time: t })} onPress={() => toggle(t)} />
        ))}
      </Row>
      <Text variant="small" tone="textMuted" style={{ marginTop: Spacing.sm }}>
        55-minute reformer by default — change length, name or plan later from the Week tab.
      </Text>

      {drafts.length ? (
        <>
          <Rule style={{ marginVertical: Spacing.lg }} />
          <Eyebrow>Adding</Eyebrow>
          <Spacer size="xs" />
          <View style={{ gap: 4 }}>
            {drafts
              .slice()
              .sort((a, b) => WEEK_ORDER.indexOf(a.weekday as 0) - WEEK_ORDER.indexOf(b.weekday as 0) || a.time.localeCompare(b.time))
              .map((d) => (
                <Row key={key(d)} style={{ justifyContent: "space-between" }}>
                  <Text>
                    {WEEKDAYS_LONG[d.weekday]} {d.time} · {studios.data?.find((s) => s.id === d.studioId)?.name}
                  </Text>
                  <Pressable onPress={() => setDrafts((ds) => ds.filter((x) => key(x) !== key(d)))} hitSlop={10}>
                    <Text variant="small" tone="textMuted">
                      Remove
                    </Text>
                  </Pressable>
                </Row>
              ))}
          </View>
        </>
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
  day: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: Radius.md, borderWidth: 1 },
});
