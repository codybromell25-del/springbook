import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { SessionRow } from "@/components/schedule-bits";
import { Button, Eyebrow, Row, Rule, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Fonts, Radius, Spacing } from "@/constants/theme";
import { useClasses, useStudios } from "@/lib/data";
import { WEEKDAYS_SHORT, addDays, dateKey, sessionDate, startOfWeek, useSessions, useSlots } from "@/lib/schedule";

/**
 * Week: a Mon–Sun strip, then the chosen day's sessions. Arrows move a week;
 * tapping a day chip picks it. Rows open the session sheet.
 */
export default function Week() {
  const router = useRouter();
  const c = useColors();
  const studios = useStudios();
  const classes = useClasses();
  const slots = useSlots();
  const today = dateKey(new Date());
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [selected, setSelected] = useState(today);

  const range = useMemo(() => ({ from: weekStart.toISOString(), to: addDays(weekStart, 7).toISOString() }), [weekStart]);
  const sessions = useSessions(range);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const byDay = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of sessions.data ?? []) {
      const k = dateKey(sessionDate(s));
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [sessions.data]);
  const daySessions = (sessions.data ?? []).filter((s) => dateKey(sessionDate(s)) === selected);

  function shift(n: number) {
    const next = addDays(weekStart, n * 7);
    setWeekStart(next);
    // keep the same weekday selected
    const idx = days.findIndex((d) => dateKey(d) === selected);
    setSelected(dateKey(addDays(next, idx < 0 ? 0 : idx)));
  }

  function goToday() {
    setWeekStart(startOfWeek(new Date()));
    setSelected(today);
  }

  const monthLabel = weekStart.toLocaleDateString("en-IE", { month: "long", year: "numeric" });
  const selectedDate = days.find((d) => dateKey(d) === selected) ?? new Date();
  const dayLabel = selected === today ? "Today" : selectedDate.toLocaleDateString("en-IE", { weekday: "long", day: "numeric", month: "long" });
  const studioFor = (id: string) => studios.data?.find((s) => s.id === id);
  const classTitle = (id: string | null) => classes.data?.find((k) => k.id === id)?.title;
  const noSlots = slots.data && slots.data.length === 0;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: Spacing.xxl }} showsVerticalScrollIndicator={false}>
        <Row style={{ justifyContent: "space-between", alignItems: "flex-end", paddingTop: Spacing.sm, paddingBottom: Spacing.md }}>
          <View>
            <Eyebrow>{monthLabel}</Eyebrow>
            <Text variant="title">Week</Text>
          </View>
          <Row style={{ gap: 4 }}>
            <Pressable onPress={() => router.push("/(tabs)/schedule/import")} hitSlop={8} accessibilityRole="button" accessibilityLabel="Import from calendar" style={[styles.iconBtn, { borderColor: c.border }]}>
              <Ionicons name="download-outline" size={18} color={c.text} />
            </Pressable>
            <Button title="+ Weekly class" kind="secondary" style={{ minHeight: 40, paddingHorizontal: Spacing.sm + 4 }} onPress={() => router.push({ pathname: "/(tabs)/schedule/slot", params: { weekday: String(selectedDate.getDay()) } })} />
          </Row>
        </Row>

        {/* Week strip */}
        <Row style={{ gap: 4 }}>
          <Pressable onPress={() => shift(-1)} hitSlop={8} accessibilityLabel="Previous week" style={styles.arrow}>
            <Ionicons name="chevron-back" size={18} color={c.text} />
          </Pressable>
          <Row style={{ flex: 1, justifyContent: "space-between", gap: 2 }}>
            {days.map((d) => {
              const k = dateKey(d);
              const on = k === selected;
              const isToday = k === today;
              const n = byDay.get(k) ?? 0;
              return (
                <Pressable
                  key={k}
                  onPress={() => setSelected(k)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={d.toLocaleDateString("en-IE", { weekday: "long", day: "numeric" })}
                  style={[styles.day, { backgroundColor: on ? c.ink : "transparent", borderColor: isToday ? c.ink : "transparent" }]}
                >
                  <Text variant="small" style={{ fontSize: 10, letterSpacing: 0.8, textTransform: "uppercase", color: on ? c.inkText : c.textMuted }}>
                    {WEEKDAYS_SHORT[d.getDay()]}
                  </Text>
                  <Text style={{ fontFamily: Fonts.serif, fontSize: 18, color: on ? c.inkText : c.text }}>{d.getDate()}</Text>
                  <View style={{ height: 5, width: 5, borderRadius: 3, marginTop: 2, backgroundColor: n ? (on ? c.inkText : c.text) : "transparent" }} />
                </Pressable>
              );
            })}
          </Row>
          <Pressable onPress={() => shift(1)} hitSlop={8} accessibilityLabel="Next week" style={styles.arrow}>
            <Ionicons name="chevron-forward" size={18} color={c.text} />
          </Pressable>
        </Row>
        <Spacer size="md" />
        <Rule />
        <Spacer size="md" />

        <Row style={{ justifyContent: "space-between" }}>
          <Eyebrow>{dayLabel}</Eyebrow>
          {selected !== today ? (
            <Pressable onPress={goToday} hitSlop={8}>
              <Text variant="small" tone="textSecondary" style={{ textDecorationLine: "underline" }}>
                Back to today
              </Text>
            </Pressable>
          ) : null}
        </Row>
        <Spacer size="xs" />

        {daySessions.length ? (
          <View>
            {daySessions.map((s) => (
              <SessionRow key={s.id} session={s} studio={studioFor(s.studio_id)} className={classTitle(s.class_id)} onPress={() => router.push({ pathname: "/(tabs)/schedule/session", params: { id: s.id } })} />
            ))}
          </View>
        ) : (
          <View style={{ paddingVertical: Spacing.lg }}>
            <Text variant="heading">Nothing on.</Text>
            <Pressable onPress={() => router.push({ pathname: "/(tabs)/schedule/session", params: { date: selected } })} hitSlop={8} style={{ marginTop: 6 }}>
              <Text tone="textSecondary" style={{ textDecorationLine: "underline" }}>
                Add a one-off class
              </Text>
            </Pressable>
          </View>
        )}

        {noSlots ? (
          <>
            <Spacer size="xl" />
            <Rule ornament />
            <Spacer size="lg" />
            <Text variant="heading">Set your weekly timetable</Text>
            <Text tone="textSecondary" style={{ marginTop: 4 }}>
              Add each regular class once and Spring Notes fills in the weeks ahead, so Home knows what&apos;s next and Money knows what to expect.
            </Text>
            <Spacer />
            <Row>
              <Button title="+ Weekly class" style={{ flex: 1 }} onPress={() => router.push("/(tabs)/schedule/slot")} />
              <Button title="Import" kind="secondary" style={{ flex: 1 }} onPress={() => router.push("/(tabs)/schedule/import")} />
            </Row>
          </>
        ) : slots.data?.length ? (
          <>
            <Spacer size="xl" />
            <Eyebrow>Weekly classes</Eyebrow>
            <Spacer size="xs" />
            {slots.data.map((sl) => {
              const ended = sl.ends_on && sl.ends_on < today;
              return (
                <Pressable key={sl.id} onPress={() => router.push({ pathname: "/(tabs)/schedule/slot", params: { id: sl.id } })} accessibilityRole="button" style={({ pressed }) => [styles.slotRow, { borderBottomColor: c.border, opacity: pressed ? 0.6 : 1 }]}>
                  <Text style={{ color: c.brass, fontSize: 8 }}>◆</Text>
                  <Text variant="bodyStrong" style={{ width: 92, color: ended ? c.textMuted : c.text }}>
                    {WEEKDAYS_SHORT[sl.weekday]} {sl.start_time.slice(0, 5)}
                  </Text>
                  <Text numberOfLines={1} style={{ flex: 1, color: ended ? c.textMuted : c.text }}>
                    {sl.title || classTitle(sl.default_class_id) || "Class"} · {studioFor(sl.studio_id)?.name ?? "Studio"}
                  </Text>
                  {sl.ends_on ? (
                    <Text variant="small" tone="textMuted">
                      {ended ? "Ended" : `Until ${new Date(sl.ends_on).toLocaleDateString("en-IE", { day: "numeric", month: "short" })}`}
                    </Text>
                  ) : null}
                  <Ionicons name="chevron-forward" size={14} color={c.textMuted} />
                </Pressable>
              );
            })}
          </>
        ) : null}
        <Spacer size="xl" />
        <Rule ornament />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 40, height: 40, borderRadius: Radius.sm, borderWidth: StyleSheet.hairlineWidth, alignItems: "center", justifyContent: "center" },
  arrow: { minWidth: 28, minHeight: 56, alignItems: "center", justifyContent: "center" },
  day: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: Radius.md, borderWidth: 1 },
  slotRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
});
