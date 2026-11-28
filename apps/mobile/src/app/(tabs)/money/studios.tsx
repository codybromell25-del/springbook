import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet } from "react-native";

import { Button, Card, Input, Row, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";
import { formatMoney, useStudios, useUpsertStudio, type Studio } from "@/lib/data";

const BRANDS: { id: Studio["reformer_brand"]; label: string }[] = [
  { id: "balanced_body", label: "Balanced Body" },
  { id: "merrithew", label: "Merrithew" },
  { id: "generic", label: "Other" },
];

export default function Studios() {
  const router = useRouter();
  const c = useColors();
  const studios = useStudios();
  const upsert = useUpsertStudio();
  const [editing, setEditing] = useState<Partial<Studio> | null>(null);

  async function save() {
    if (!editing?.name?.trim()) return;
    await upsert.mutateAsync({ ...editing, name: editing.name.trim(), pay_rate_cents: editing.pay_rate_cents ?? 0 });
    setEditing(null);
  }

  if (editing) {
    const euros = editing.pay_rate_cents != null ? String(editing.pay_rate_cents / 100) : "";
    return (
      <Screen>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: Spacing.xxl }}>
          <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.md }}>
            <Text variant="title">{editing.id ? "Edit studio" : "New studio"}</Text>
            <Button title="Cancel" kind="ghost" onPress={() => setEditing(null)} style={{ minHeight: 44 }} />
          </Row>
          <Text variant="small" tone="textSecondary">Studio name</Text>
          <Spacer size="xs" />
          <Input placeholder="e.g. Reform Dublin 2" value={editing.name ?? ""} onChangeText={(name) => setEditing({ ...editing, name })} autoFocus />
          <Spacer />
          <Text variant="small" tone="textSecondary">Pay per class (€)</Text>
          <Spacer size="xs" />
          <Input
            placeholder="40"
            keyboardType="decimal-pad"
            defaultValue={euros}
            onChangeText={(v) => setEditing({ ...editing, pay_rate_cents: Math.round(parseFloat(v.replace(",", ".") || "0") * 100) })}
          />
          <Spacer />
          <Text variant="small" tone="textSecondary">Reformer brand (sets spring colours)</Text>
          <Spacer size="xs" />
          <Row style={{ flexWrap: "wrap" }}>
            {BRANDS.map((b) => {
              const on = (editing.reformer_brand ?? "generic") === b.id;
              return (
                <Pressable key={b.id} onPress={() => setEditing({ ...editing, reformer_brand: b.id })} style={[styles.chip, { backgroundColor: on ? c.accent : c.surface }]}>
                  <Text variant="bodyStrong" style={{ color: on ? c.accentText : c.text }}>{b.label}</Text>
                </Pressable>
              );
            })}
          </Row>
          <Spacer size="xl" />
          <Button title="Save studio" onPress={save} loading={upsert.isPending} disabled={!editing.name?.trim()} />
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen>
      <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.md }}>
        <Row>
          <Button title="‹" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44, paddingHorizontal: Spacing.sm }} />
          <Text variant="title">Studios</Text>
        </Row>
        <Button title="Add" onPress={() => setEditing({ reformer_brand: "generic", currency: "EUR" })} style={{ minHeight: 44 }} />
      </Row>
      <FlatList
        data={studios.data ?? []}
        keyExtractor={(s) => s.id}
        contentContainerStyle={{ gap: Spacing.sm }}
        renderItem={({ item }) => (
          <Pressable onPress={() => setEditing(item)}>
            <Card>
              <Row style={{ justifyContent: "space-between" }}>
                <Text variant="bodyStrong">{item.name}</Text>
                <Text>{formatMoney(item.pay_rate_cents, item.currency)}</Text>
              </Row>
              <Text variant="small" tone="textMuted">{BRANDS.find((b) => b.id === item.reformer_brand)?.label} reformer</Text>
            </Card>
          </Pressable>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: Spacing.md, minHeight: 44, justifyContent: "center", borderRadius: Radius.pill },
});
