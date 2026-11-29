import Ionicons from "@expo/vector-icons/Ionicons";
import { countSpringChanges } from "@springnotes/shared";
import { useRouter } from "expo-router";
import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Banner } from "@/components/banner";
import { OfflineBadge } from "@/components/offline-badge";
import { SpringDots } from "@/components/spring-dots";
import { Button, Card, Eyebrow, Row, Rule, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Fonts, Radius, Spacing } from "@/constants/theme";
import { formatMoney, monthRange, useClassItems, useClassLogs, useClasses, useProfile, useStudios, yearRange } from "@/lib/data";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

/**
 * Home: the one screen an instructor opens before class.
 * Up next → run it. This month → who owes you. Quick actions.
 */
export default function Home() {
  const router = useRouter();
  const c = useColors();
  const profile = useProfile();
  const classes = useClasses();
  const studios = useStudios();
  const month = useClassLogs(monthRange());
  const year = useClassLogs(yearRange());

  const next = classes.data?.[0];
  const nextItems = useClassItems(next?.id);
  const nextStudio = studios.data?.find((s) => s.id === next?.studio_id);
  const brand = nextStudio?.reformer_brand ?? "generic";
  const springSeq = (nextItems.data ?? []).map((i) => i.springs).filter(Boolean);
  const changes = countSpringChanges(nextItems.data?.map((i) => i.springs) ?? []);
  const mins = Math.round((nextItems.data ?? []).reduce((s, i) => s + i.duration_sec, 0) / 60);

  const owed = useMemo(() => {
    const byStudio = new Map<string, number>();
    for (const l of month.data ?? []) if (!l.paid_at) byStudio.set(l.studio_id, (byStudio.get(l.studio_id) ?? 0) + l.pay_cents);
    return byStudio;
  }, [month.data]);
  const owedTotal = [...owed.values()].reduce((s, v) => s + v, 0);
  const yearTotal = (year.data ?? []).reduce((s, l) => s + l.pay_cents, 0);
  const firstName = profile.data?.full_name?.split(" ")[0];
  const today = new Date().toLocaleDateString("en-IE", { weekday: "long", day: "numeric", month: "long" });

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

        {/* Up next — the whole card is the Start button */}
        <Eyebrow>Up next</Eyebrow>
        <Spacer size="sm" />
        {next ? (
          <Pressable
            accessibilityLabel={`Start ${next.title}`}
            onPress={() =>
              nextItems.data?.length
                ? router.push({ pathname: "/(tabs)/plan/[id]/run", params: { id: next.id } })
                : router.push({ pathname: "/(tabs)/plan/[id]", params: { id: next.id } })
            }
          >
            {({ pressed }) => (
              <Card style={{ opacity: pressed ? 0.8 : 1, padding: Spacing.lg }}>
                {nextStudio ? (
                  <Text variant="small" tone="textSecondary">
                    {nextStudio.name}
                  </Text>
                ) : null}
                <Text variant="heading" style={{ marginTop: 2 }}>
                  {next.title}
                </Text>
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
                  {nextItems.data?.length ?? 0} exercises · {changes} spring changes · {mins || next.length_min} min
                </Text>
                <Spacer />
                <Row style={{ justifyContent: "space-between" }}>
                  <Row style={{ gap: 6 }}>
                    <Ionicons name={nextItems.data?.length ? "play" : "create-outline"} size={14} color={c.text} />
                    <Text variant="bodyStrong" style={{ fontSize: 15 }}>
                      {nextItems.data?.length ? "Tap to start" : "Tap to add exercises"}
                    </Text>
                  </Row>
                  <Row>
                    <Button title="Edit" kind="ghost" style={{ minHeight: 40, paddingHorizontal: Spacing.sm }} onPress={() => router.push({ pathname: "/(tabs)/plan/[id]", params: { id: next.id } })} />
                    <Button title="Card" kind="secondary" style={{ minHeight: 40, paddingHorizontal: Spacing.md }} onPress={() => router.push({ pathname: "/(tabs)/plan/[id]/card", params: { id: next.id } })} />
                  </Row>
                </Row>
              </Card>
            )}
          </Pressable>
        ) : (
          <Card style={{ padding: Spacing.lg }}>
            <Text variant="heading">No class planned yet</Text>
            <Text variant="small" tone="textSecondary" style={{ marginTop: 4 }}>
              Build one in a couple of minutes — pick mat or reformer and drag in exercises.
            </Text>
            <Spacer />
            <Button title="Build a class" kind="accent" onPress={() => router.push("/(tabs)/plan/new")} />
          </Card>
        )}

        <Spacer size="xl" />
        <Eyebrow>This month</Eyebrow>
        <Spacer size="sm" />
        <Row style={{ alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Text variant="numeral" numberOfLines={1} adjustsFontSizeToFit>{formatMoney(owedTotal)}</Text>
            <Text variant="small" tone="textSecondary">
              owed across {owed.size} {owed.size === 1 ? "studio" : "studios"}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="numeral" numberOfLines={1} adjustsFontSizeToFit>{formatMoney(yearTotal)}</Text>
            <Text variant="small" tone="textSecondary">
              earned in {new Date().getFullYear()}
            </Text>
          </View>
        </Row>
        <Spacer size="sm" />
        {(studios.data ?? [])
          .filter((s) => owed.get(s.id))
          .slice(0, 4)
          .map((s) => (
            <Pressable key={s.id} onPress={() => router.push({ pathname: "/(tabs)/money/invoice", params: { studioId: s.id } })}>
              <Row style={[styles.studioRow, { borderBottomColor: c.border }]}>
                <Text style={{ color: c.brass, fontSize: 8 }}>◆</Text>
                <Text style={{ flex: 1 }}>{s.name}</Text>
                <Text style={{ fontFamily: Fonts.serif, fontSize: 20 }}>{formatMoney(owed.get(s.id)!, s.currency)}</Text>
                <Ionicons name="chevron-forward" size={14} color={c.textMuted} />
              </Row>
            </Pressable>
          ))}
        {!studios.data?.length ? (
          <Button title="Add your studios" kind="ghost" onPress={() => router.push("/(tabs)/money/studios")} />
        ) : null}

        <Spacer size="xl" />
        <Eyebrow>Quick</Eyebrow>
        <Spacer size="sm" />
        <Row style={{ gap: Spacing.sm }}>
          <Tile icon="add-outline" label="New class" onPress={() => router.push("/(tabs)/plan/new")} />
          <Tile icon="checkmark-done-outline" label="Log a class" onPress={() => (next ? router.push({ pathname: "/(tabs)/plan/[id]/log", params: { id: next.id } }) : router.push("/(tabs)/plan/new"))} />
          <Tile icon="book-outline" label="Library" onPress={() => router.push("/(tabs)/library")} />
        </Row>
        <Spacer size="xl" />
        <Rule ornament />
      </ScrollView>
    </Screen>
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
  tile: { flex: 1, aspectRatio: 1.15, borderRadius: Radius.md, borderWidth: StyleSheet.hairlineWidth, alignItems: "center", justifyContent: "center" },
});
