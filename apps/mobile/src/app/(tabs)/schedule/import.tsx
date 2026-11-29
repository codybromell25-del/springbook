import Ionicons from "@expo/vector-icons/Ionicons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { toast } from "@/components/toast";
import { Button, Chip, Eyebrow, Row, Rule, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Fonts, Spacing } from "@/constants/theme";
import { useStudios } from "@/lib/data";
import { calendarSupported, readDeviceEvents, type DeviceEvent } from "@/lib/device-calendar";
import { WEEKDAYS_LONG, WEEKDAYS_SHORT, dateKey, feedUrl, hhmm, useAddOneOffSession, useCalendarFeed, useEnsureCalendarFeed, useEnsureSessions, useUpsertSlot } from "@/lib/schedule";

const MAP_KEY = "springnotes.importStudioMap";

type Group = { key: string; title: string; weekday: number; time: string; lengthMin: number; events: DeviceEvent[]; weekly: boolean };

/**
 * Import from the phone calendar: events for the next 28 days, tick the ones
 * that are classes, give each a studio. Repeats (same weekday + time + title
 * at least twice) become weekly classes; the rest become one-off sessions.
 */
export default function ImportCalendar() {
  const router = useRouter();
  const c = useColors();
  const studios = useStudios();
  const upsertSlot = useUpsertSlot();
  const addOneOff = useAddOneOffSession();
  const regenerate = useEnsureSessions();
  const [events, setEvents] = useState<DeviceEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [studioFor, setStudioFor] = useState<Record<string, string>>({}); // title → studio id
  const [weeklyOff, setWeeklyOff] = useState<Set<string>>(new Set()); // groups the user wants as one-offs

  useEffect(() => {
    AsyncStorage.getItem(MAP_KEY)
      .then((v) => v && setStudioFor(JSON.parse(v) as Record<string, string>))
      .catch(() => undefined);
  }, []);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const ev = await readDeviceEvents(28);
      setEvents(ev);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const groups = useMemo<Group[]>(() => {
    const m = new Map<string, Group>();
    for (const e of events ?? []) {
      const weekday = e.start.getDay();
      const time = hhmm(e.start);
      const key = `${e.title.toLowerCase()}|${weekday}|${time}`;
      const g = m.get(key) ?? { key, title: e.title, weekday, time, lengthMin: Math.max(15, Math.round((e.end.getTime() - e.start.getTime()) / 60_000)), events: [], weekly: false };
      g.events.push(e);
      m.set(key, g);
    }
    for (const g of m.values()) g.weekly = g.events.length >= 2 || g.events.some((e) => e.recurring);
    return [...m.values()].sort((a, b) => a.events[0].start.getTime() - b.events[0].start.getTime());
  }, [events]);

  const toggle = (id: string) =>
    setTicked((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const selected = groups.filter((g) => ticked.has(g.key));
  const missingStudio = selected.some((g) => !studioFor[g.title]);

  async function importAll() {
    setError(null);
    try {
      let slots = 0;
      let singles = 0;
      for (const g of selected) {
        const studio = studios.data?.find((s) => s.id === studioFor[g.title]);
        if (!studio) continue;
        if (g.weekly && !weeklyOff.has(g.key)) {
          await upsertSlot.mutateAsync({
            studio_id: studio.id,
            weekday: g.weekday,
            start_time: `${g.time}:00`,
            length_min: [45, 55, 60].includes(g.lengthMin) ? g.lengthMin : 55,
            apparatus: "reformer",
            title: g.title,
            default_class_id: null,
            pay_cents: null,
            starts_on: dateKey(g.events[0].start),
            calendar_event_id: g.events[0].id,
          });
          slots += 1;
        } else {
          for (const e of g.events) {
            await addOneOff.mutateAsync({ studio, scheduled_at: e.start.toISOString(), length_min: g.lengthMin, title: g.title });
            singles += 1;
          }
        }
      }
      await AsyncStorage.setItem(MAP_KEY, JSON.stringify(studioFor)).catch(() => undefined);
      await regenerate();
      toast(`Imported ${slots ? `${slots} weekly ${slots === 1 ? "class" : "classes"}` : ""}${slots && singles ? " and " : ""}${singles ? `${singles} one-off${singles === 1 ? "" : "s"}` : ""}`.trim() || "Nothing to import");
      router.back();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  if (!calendarSupported) return <WebFallback />;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: Spacing.xxl }} showsVerticalScrollIndicator={false}>
        <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
          <Eyebrow>Next 28 days</Eyebrow>
          <Button title="Close" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44 }} />
        </Row>
        <Text variant="title">Import from calendar</Text>
        <Text tone="textSecondary" style={{ marginTop: 4 }}>
          Tick the events that are your classes and say which studio each one is at. Repeats become weekly classes.
        </Text>
        <Rule ornament style={{ marginVertical: Spacing.lg }} />

        {!events ? (
          <Button title="Read my calendar" onPress={load} loading={loading} style={{ minHeight: 56 }} />
        ) : groups.length === 0 ? (
          <Text tone="textSecondary">No timed events in the next four weeks.</Text>
        ) : (
          groups.map((g) => {
            const on = ticked.has(g.key);
            const asWeekly = g.weekly && !weeklyOff.has(g.key);
            return (
              <View key={g.key} style={[styles.group, { borderBottomColor: c.border }]}>
                <Pressable onPress={() => toggle(g.key)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={{ flexDirection: "row", alignItems: "center", gap: Spacing.sm }}>
                  <Ionicons name={on ? "checkbox" : "square-outline"} size={22} color={c.text} />
                  <View style={{ flex: 1 }}>
                    <Text variant="bodyStrong" numberOfLines={1}>
                      {g.title}
                    </Text>
                    <Text variant="small" tone="textMuted">
                      {g.weekly ? `${WEEKDAYS_LONG[g.weekday]}s` : `${WEEKDAYS_SHORT[g.weekday]} ${g.events[0].start.getDate()} ${g.events[0].start.toLocaleDateString("en-IE", { month: "short" })}`} · {g.time} · {g.lengthMin} min
                      {g.weekly ? ` · ${g.events.length}×` : ""}
                    </Text>
                  </View>
                </Pressable>
                {on ? (
                  <View style={{ paddingLeft: 30, paddingTop: Spacing.sm, gap: Spacing.sm }}>
                    <Row style={{ flexWrap: "wrap", gap: 6 }}>
                      {(studios.data ?? []).map((s) => (
                        <Chip key={s.id} label={s.name} on={studioFor[g.title] === s.id} onPress={() => setStudioFor({ ...studioFor, [g.title]: s.id })} />
                      ))}
                    </Row>
                    {g.weekly ? (
                      <Row style={{ gap: 6 }}>
                        <Chip label="Add as weekly class" on={asWeekly} onPress={() => setWeeklyOff((p) => { const n = new Set(p); n.delete(g.key); return n; })} />
                        <Chip label="Just these dates" on={!asWeekly} onPress={() => setWeeklyOff((p) => new Set(p).add(g.key))} />
                      </Row>
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          })
        )}

        {error ? (
          <Text variant="small" tone="danger" style={{ marginTop: Spacing.sm }}>
            {error}
          </Text>
        ) : null}

        {events && groups.length ? (
          <>
            <Spacer size="xl" />
            {!studios.data?.length ? <Button title="Add a studio first" kind="secondary" onPress={() => router.push("/(tabs)/money/studios")} /> : null}
            <Button
              title={selected.length ? `Import ${selected.length} ${selected.length === 1 ? "class" : "classes"}` : "Tick the classes to import"}
              onPress={importAll}
              disabled={!selected.length || missingStudio}
              loading={upsertSlot.isPending || addOneOff.isPending}
              style={{ minHeight: 56 }}
            />
            {missingStudio ? (
              <Text variant="small" tone="textMuted" style={{ marginTop: Spacing.sm, textAlign: "center" }}>
                Pick a studio for each ticked class.
              </Text>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

/** On web there is no device calendar: offer the subscribe link instead. */
function WebFallback() {
  const router = useRouter();
  const feed = useCalendarFeed();
  const ensure = useEnsureCalendarFeed();
  const token = feed.data?.token;

  return (
    <Screen>
      <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
        <Eyebrow>Calendar</Eyebrow>
        <Button title="Close" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44 }} />
      </Row>
      <Text variant="title">Import works in the phone app</Text>
      <Text tone="textSecondary" style={{ marginTop: 4 }}>
        Open Spring Notes on your phone to read classes from its calendar. From here you can subscribe to your schedule instead:
      </Text>
      <Rule ornament style={{ marginVertical: Spacing.lg }} />
      {token ? (
        <>
          <Text selectable style={{ fontFamily: Fonts.sans, fontSize: 13 }}>
            {feedUrl(token)}
          </Text>
          <Spacer size="sm" />
          <Button title="Copy link" kind="secondary" onPress={async () => { await Clipboard.setStringAsync(feedUrl(token)); toast("Link copied"); }} />
        </>
      ) : (
        <Button title="Create my calendar link" onPress={() => ensure.mutate()} loading={ensure.isPending || feed.isLoading} />
      )}
      {Platform.OS === "web" ? (
        <Text variant="small" tone="textMuted" style={{ marginTop: Spacing.md }}>
          Google Calendar: Other calendars → + → From URL. Apple Calendar: File → New Calendar Subscription.
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
});
