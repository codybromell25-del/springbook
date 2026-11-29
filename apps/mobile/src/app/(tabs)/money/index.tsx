import { useRouter } from "expo-router";
import { useMemo } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { Button, Card, EmptyState, Eyebrow, Row, Rule, Screen, Spacer, Text } from "@/components/ui";
import { Spacing } from "@/constants/theme";
import { formatMoney, monthRange, useClassLogs, useStudios, yearRange } from "@/lib/data";
import { summariseMoney } from "@/lib/schedule";

export default function MoneyHome() {
  const router = useRouter();
  const studios = useStudios();
  const month = useClassLogs(monthRange());
  const year = useClassLogs(yearRange());

  // Per studio: owed = taught (and fee-bearing cancelled) not yet paid; planned = still to come this month.
  const byStudio = useMemo(() => {
    const map = new Map<string, { owed: number; paid: number; taught: number; planned: number; cancelled: number; currency: string }>();
    for (const log of month.data ?? []) {
      const e = map.get(log.studio_id) ?? { owed: 0, paid: 0, taught: 0, planned: 0, cancelled: 0, currency: log.currency };
      if (log.status === "planned") e.planned += 1;
      else if (log.status === "taught") {
        e.taught += 1;
        if (log.paid_at) e.paid += log.pay_cents;
        else e.owed += log.pay_cents;
      } else if (log.status === "cancelled") {
        e.cancelled += 1;
        if (log.cancellation_fee_cents > 0) {
          if (log.paid_at) e.paid += log.cancellation_fee_cents;
          else e.owed += log.cancellation_fee_cents;
        }
      }
      map.set(log.studio_id, e);
    }
    return map;
  }, [month.data]);

  const money = useMemo(() => summariseMoney(month.data), [month.data]);
  const yearTotal = useMemo(() => summariseMoney(year.data).taught, [year.data]);
  const monthName = new Date().toLocaleString("en-IE", { month: "long" });

  if (studios.data && studios.data.length === 0) {
    return (
      <Screen>
        <Row style={{ paddingVertical: Spacing.md }}>
          <Text variant="title">Money</Text>
        </Row>
        <EmptyState
          title="Add your first studio"
          body="Put in each studio you teach for and what they pay you per class. Every class you log then adds up automatically."
          action={<Button title="Add a studio" onPress={() => router.push("/(tabs)/money/studios")} />}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: Spacing.xxl }}>
        <Row style={{ justifyContent: "space-between", alignItems: "flex-end", paddingTop: Spacing.sm, paddingBottom: Spacing.md }}>
          <View>
            <Eyebrow>{monthName}</Eyebrow>
            <Text variant="title">Money</Text>
          </View>
          <Button title="Studios" kind="secondary" onPress={() => router.push("/(tabs)/money/studios")} style={{ minHeight: 40 }} />
        </Row>

        <Row style={{ alignItems: "flex-start", marginBottom: Spacing.lg }}>
          <View style={{ flex: 1 }}>
            <Text variant="numeral" numberOfLines={1} adjustsFontSizeToFit>{formatMoney(money.expected)}</Text>
            <Text variant="small" tone="textSecondary">expected · {money.plannedCount + money.taughtCount} classes</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="numeral" numberOfLines={1} adjustsFontSizeToFit>{formatMoney(money.taught)}</Text>
            <Text variant="small" tone="textSecondary">
              taught · {money.taughtCount}{money.cancelled ? ` · ${money.cancelled} cancelled${money.cancelledFees ? ` (${formatMoney(money.cancelledFees)} fees)` : ""}` : ""}
            </Text>
          </View>
        </Row>

        <Eyebrow>Who owes you</Eyebrow>
        <Spacer size="sm" />
        {(studios.data ?? []).map((s) => {
          const e = byStudio.get(s.id);
          return (
            <Pressable key={s.id} onPress={() => router.push({ pathname: "/(tabs)/money/invoice", params: { studioId: s.id } })}>
              {({ pressed }) => (
                <Card style={{ marginBottom: Spacing.sm, opacity: pressed ? 0.7 : 1 }}>
                  <Row style={{ justifyContent: "space-between" }}>
                    <Text variant="heading">{s.name}</Text>
                    <Text variant="numeral" style={{ fontSize: 22, lineHeight: 26 }}>{formatMoney(e?.owed ?? 0, s.currency)}</Text>
                  </Row>
                  <Text variant="small" tone="textMuted">
                    {e?.taught ?? 0} taught{e?.planned ? ` · ${e.planned} to come` : ""}{e?.cancelled ? ` · ${e.cancelled} cancelled` : ""} · {formatMoney(s.pay_rate_cents, s.currency)} per class
                    {e?.paid ? ` · ${formatMoney(e.paid, s.currency)} paid` : ""} · tap to invoice
                  </Text>
                </Card>
              )}
            </Pressable>
          );
        })}

        <Spacer size="lg" />
        <Rule ornament />
        <View style={{ alignItems: "center", paddingVertical: Spacing.lg }}>
          <Eyebrow>{new Date().getFullYear()} so far</Eyebrow>
          <Text variant="display" style={{ marginTop: 4 }}>{formatMoney(yearTotal)}</Text>
          <Text variant="small" tone="textMuted">Taught classes and fees — your running total for the tax return</Text>
        </View>
        <Rule ornament />
      </ScrollView>
    </Screen>
  );
}
