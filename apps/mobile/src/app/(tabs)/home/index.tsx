import Ionicons from "@expo/vector-icons/Ionicons";
import { countSpringChanges } from "@springnotes/shared";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Banner } from "@/components/banner";
import { OfflineBadge } from "@/components/offline-badge";
import { SpringDots } from "@/components/spring-dots";
import { toast } from "@/components/toast";
import { Button, Card, Eyebrow, Row, Rule, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Fonts, Radius, Spacing } from "@/constants/theme";
import { formatMoney, monthRange, useClassItems, useClassLogs, useClasses, useProfile, useStudios, yearRange } from "@/lib/data";
import { WEEKDAYS_LONG, addDays, friendlyTime, hhmm, sessionDate, startOfDay, summariseMoney, useSessions, useSetSessionStatus, type Session } from "@/lib/schedule";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

/**
 * Home: the one screen an instructor opens before class.
 * Did last week happen? → Up next (from the schedule) → This month → Quick.
 */
export default function Home() {
  const router = useRouter();
  const c = useColors();
  const profile = useProfile();
  const classes = useClasses();
  const studios = useStudios();
  const month = useClassLogs(monthRange());
  const year = useClassLogs(yearRange());
  const setStatus = useSetSessionStatus();

  // One window: 7 days back (nudges) to 42 days ahead (up next).
  const window = useMemo(() => {
    const today = startOfDay(new Date());
    return { from: addDays(today, -7).toISOString(), to: addDays(today, 42).toISOString() };
  }, []);
  const sessions = useSessions(window);

  // Fixed per mount: Home remounts on each visit, which is as fresh as nudges need to be.
  const [now] = useState(() => Date.now());
  const nudges = useMemo(
    () => (sessions.data ?? []).filter((s) => s.status === "planned" && sessionDate(s).getTime() + s.length_min * 60_000 < now).slice(0, 3),
    [sessions.data, now]
  );
  const next = useMemo(() => {
    const today = startOfDay(new Date()).getTime();
    return (sessions.data ?? []).find((s) => s.status === "planned" && sessionDate(s).getTime() >= today && sessionDate(s).getTime() + s.length_min * 60_000 >= now);
  }, [sessions.data, now]);

  const nextClass = classes.data?.find((k) => k.id === next?.class_id);
  const nextItems = useClassItems(nextClass?.id);
  const nextStudio = studios.data?.find((s) => s.id === next?.studio_id);
  const brand = nextStudio?.reformer_brand ?? "generic";
  const springSeq = (nextItems.data ?? []).map((i) => i.springs).filter(Boolean);
  const changes = countSpringChanges(nextItems.data?.map((i) => i.springs) ?? []);
  const mins = Math.round((nextItems.data ?? []).reduce((s, i) => s + i.duration_sec, 0) / 60);
  const hasPlan = !!nextClass && !!nextItems.data?.length;

  const money = useMemo(() => summariseMoney(month.data), [month.data]);
  const yearTaught = useMemo(() => summariseMoney(year.data).taught, [year.data]);
  const firstName = profile.data?.full_name?.split(" ")[0];
  const today = new Date().toLocaleDateString("en-IE", { weekday: "long", day: "numeric", month: "long" });

  function openNext() {
    if (!next) return;
    if (hasPlan) router.push({ pathname: "/(tabs)/plan/[id]/run", params: { id: nextClass!.id, sessionId: next.id } });
    else if (nextClass) router.push({ pathname: "/(tabs)/plan/[id]", params: { id: nextClass.id } });
    else router.push({ pathname: "/(tabs)/schedule/session", params: { id: next.id } });
  }

  function answer(s: Session, status: "taught" | "cancelled" | "covered") {
    const label = WEEKDAYS_LONG[sessionDate(s).getDay()];
    setStatus.mutate({ id: s.id, status, scheduled_at: s.scheduled_at });
    toast(status === "taught" ? `${label} logged · ${formatMoney(s.pay_cents, s.currency)} owed` : status === "cancelled" ? `${label} marked cancelled` : `${label} marked covered`, {
      action: { label: "Undo", onPress: () => setStatus.mutate({ id: s.id, status: "planned" }) },
    });
  }

  const nextDay = next ? sessionDate(next) : null;
  const nextDayLabel = nextDay
    ? nextDay.toDateString() === new Date().toDateString()
      ? "Today"
      : nextDay.toDateString() === addDays(new Date(), 1).toDateString()
        ? "Tomorrow"
        : nextDay.toLocaleDateString("en-IE", { weekday: "long", day: "numeric", month: "short" })
    : null;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: Spacing.xxl }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingTop: Spacing.sm, paddingBottom: Spacing.lg }}>
          <OfflineBadge />
          <Eyebrow>{today}</Eyebrow>
          <Text variant="title" style={{ marginTop: 4 }}>
            {greeting()}
            {firstName ? (
              <Text variant="title" style={{ fontFamily: Fonts.serifItalic }}>
                , {firstName}
              </Text>
            ) : null}
          </Text>
        </View>

        <Banner />

        {/* Nudges: past planned sessions that need an answer */}
        {nudges.length ? (
          <>
            <Eyebrow>Did these happen?</Eyebrow>
            <Spacer size="sm" />
            {nudges.map((s) => {
              const d = sessionDate(s);
              const studio = studios.data?.find((x) => x.id === s.studio_id);
              return (
                <Card key={s.id} style={{ marginBottom: Spacing.sm }}>
                  <Text variant="bodyStrong">
                    Did {WEEKDAYS_LONG[d.getDay()]} {friendlyTime(d)} at {studio?.name ?? "the studio"} happen?
                  </Text>
                  <Text variant="small" tone="textMuted" style={{ marginTop: 2 }}>
                    {s.title || classes.data?.find((k) => k.id === s.class_id)?.title || "Class"} · {d.toLocaleDateString("en-IE", { day: "numeric", month: "short" })} · {formatMoney(s.pay_cents, s.currency)}
                  </Text>
                  <Spacer size="sm" />
                  <Row style={{ gap: 6 }}>
                    <NudgePill label="Yes" filled onPress={() => answer(s, "taught")} />
                    <NudgePill label="Cancelled" onPress={() => answer(s, "cancelled")} />
                    <NudgePill label="Covered" onPress={() => answer(s, "covered")} />
                  </Row>
                </Card>
              );
            })}
            <Spacer size="lg" />
          </>
        ) : null}

        {/* Up next — the whole card is the Start button */}
        <Eyebrow>Up next</Eyebrow>
        <Spacer size="sm" />
        {next ? (
          <Pressable accessibilityLabel={`Start ${next.title || nextClass?.title || "class"}`} onPress={openNext}>
            {({ pressed }) => (
              <Card style={{ opacity: pressed ? 0.8 : 1, padding: Spacing.lg }}>
                <Text variant="small" tone="textSecondary">
                  {nextDayLabel} {hhmm(nextDay!)} · {nextStudio?.name ?? "Studio"}
                </Text>
                <Text variant="heading" style={{ marginTop: 2 }}>
                  {next.title || nextClass?.title || "Class"}
                </Text>
                {next.title && nextClass && nextClass.title !== next.title ? (
                  <Text variant="small" tone="textMuted">
                    Plan: {nextClass.title}
                  </Text>
                ) : null}
                <Spacer size="sm" />
                {springSeq.length ? (
                  <Row style={{ gap: 6, flexWrap: "wrap" }}>
                    {springSeq.slice(0, 10).map((s, i) => (
                      <SpringDots key={i} springs={s!} brand={brand} size={9} />
                    ))}
                  </Row>
                ) : null}
                <Spacer size="xs" />
                <Text variant="small" tone="textMuted">
                  {nextClass ? `${nextItems.data?.length ?? 0} exercises · ${changes} spring changes · ${mins || next.length_min} min` : `${next.length_min} min · ${formatMoney(next.pay_cents, next.currency)} · no plan attached yet`}
                </Text>
                <Spacer />
                <Row style={{ justifyContent: "space-between" }}>
                  <Row style={{ gap: 6 }}>
                    <Ionicons name={hasPlan ? "play" : nextClass ? "create-outline" : "list-outline"} size={14} color={c.text} />
                    <Text variant="bodyStrong" style={{ fontSize: 15 }}>
                      {hasPlan ? "Tap to start" : nextClass ? "Tap to add exercises" : "Pick a plan"}
                    </Text>
                  </Row>
                  <Row>
                    <Button title="Details" kind="ghost" style={{ minHeight: 40, paddingHorizontal: Spacing.sm }} onPress={() => router.push({ pathname: "/(tabs)/schedule/session", params: { id: next.id } })} />
                    {nextClass ? (
                      <Button title="Card" kind="secondary" style={{ minHeight: 40, paddingHorizontal: Spacing.md }} onPress={() => router.push({ pathname: "/(tabs)/plan/[id]/card", params: { id: nextClass.id } })} />
                    ) : null}
                  </Row>
                </Row>
              </Card>
            )}
          </Pressable>
        ) : (
          <Card style={{ padding: Spacing.lg }}>
            <Text variant="heading">Nothing scheduled</Text>
            <Text variant="small" tone="textSecondary" style={{ marginTop: 4 }}>
              Add your weekly classes once and the next one will always be waiting here.
            </Text>
            <Spacer />
            <Row>
              <Button title="Set my week" kind="accent" style={{ flex: 1 }} onPress={() => router.push("/(tabs)/schedule")} />
              {!classes.data?.length ? <Button title="Build a class" kind="secondary" style={{ flex: 1 }} onPress={() => router.push("/(tabs)/plan/new")} /> : null}
            </Row>
          </Card>
        )}

        <Spacer size="xl" />
        <Eyebrow>This month</Eyebrow>
        <Spacer size="sm" />
        <Row style={{ alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Text variant="numeral" numberOfLines={1} adjustsFontSizeToFit>
              {formatMoney(money.expected)}
            </Text>
            <Text variant="small" tone="textSecondary">
              expected
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="numeral" numberOfLines={1} adjustsFontSizeToFit>
              {formatMoney(money.taught)}
            </Text>
            <Text variant="small" tone="textSecondary">
              taught{money.cancelled ? ` · ${money.cancelled} cancelled` : ""}
            </Text>
          </View>
        </Row>
        <Spacer size="sm" />
        {(studios.data ?? [])
          .filter((s) => money.owedByStudio.get(s.id))
          .slice(0, 4)
          .map((s) => (
            <Pressable key={s.id} onPress={() => router.push({ pathname: "/(tabs)/money/invoice", params: { studioId: s.id } })}>
              <Row style={[styles.studioRow, { borderBottomColor: c.border }]}>
                <Text style={{ color: c.brass, fontSize: 8 }}>◆</Text>
                <Text style={{ flex: 1 }}>{s.name}</Text>
                <Text variant="small" tone="textMuted">
                  owed
                </Text>
                <Text style={{ fontFamily: Fonts.serif, fontSize: 20 }}>{formatMoney(money.owedByStudio.get(s.id)!, s.currency)}</Text>
                <Ionicons name="chevron-forward" size={14} color={c.textMuted} />
              </Row>
            </Pressable>
          ))}
        <Text variant="small" tone="textMuted" style={{ marginTop: Spacing.sm }}>
          {formatMoney(yearTaught)} taught in {new Date().getFullYear()}
        </Text>
        {!studios.data?.length ? <Button title="Add your studios" kind="ghost" onPress={() => router.push("/(tabs)/money/studios")} /> : null}

        <Spacer size="xl" />
        <Eyebrow>Quick</Eyebrow>
        <Spacer size="sm" />
        <Row style={{ gap: Spacing.sm }}>
          <Tile icon="add-outline" label="New class" onPress={() => router.push("/(tabs)/plan/new")} />
          <Tile icon="calendar-outline" label="My week" onPress={() => router.push("/(tabs)/schedule")} />
          <Tile icon="checkmark-done-outline" label="Log a class" onPress={() => (next ? router.push({ pathname: "/(tabs)/schedule/session", params: { id: next.id } }) : classes.data?.[0] ? router.push({ pathname: "/(tabs)/plan/[id]/log", params: { id: classes.data[0].id } }) : router.push("/(tabs)/plan/new"))} />
        </Row>
        <Spacer size="xl" />
        <Rule ornament />
      </ScrollView>
    </Screen>
  );
}

function NudgePill({ label, filled, onPress }: { label: string; filled?: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.nudge, { backgroundColor: filled ? c.ink : "transparent", borderColor: filled ? c.ink : c.border, opacity: pressed ? 0.6 : 1 }]}>
      <Text variant="bodyStrong" style={{ fontSize: 14, color: filled ? c.inkText : c.text }}>
        {label}
      </Text>
    </Pressable>
  );
}

function Tile({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>["name"]; label: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.tile, { backgroundColor: c.surface, borderColor: c.border, opacity: pressed ? 0.7 : 1 }]} accessibilityRole="button" accessibilityLabel={label}>
      <Ionicons name={icon} size={22} color={c.text} />
      <Text variant="small" style={{ marginTop: 6, fontFamily: Fonts.sansMedium }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  studioRow: { paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  nudge: { flex: 1, minHeight: 40, alignItems: "center", justifyContent: "center", borderRadius: Radius.pill, borderWidth: 1 },
  tile: { flex: 1, aspectRatio: 1.15, borderRadius: Radius.md, borderWidth: StyleSheet.hairlineWidth, alignItems: "center", justifyContent: "center" },
});
