import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Button, Chip, Eyebrow, Input, Row, Rule, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Fonts, Radius, Spacing } from "@/constants/theme";
import { formatMoney, useStudios, useUpsertStudio, type Studio } from "@/lib/data";
import { useArchiveStudio } from "@/lib/data-extra";

const BRANDS: { id: Studio["reformer_brand"]; label: string }[] = [
  { id: "balanced_body", label: "Balanced Body" },
  { id: "merrithew", label: "Merrithew" },
  { id: "generic", label: "Other" },
];
const brandLabel = (id: Studio["reformer_brand"]) => BRANDS.find((b) => b.id === id)?.label ?? "Other";

type Draft = { name: string; euros: string; brand: Studio["reformer_brand"] };
const toCents = (euros: string) => Math.round(parseFloat(euros.replace(",", ".") || "0") * 100) || 0;
const fromCents = (cents: number) => (cents ? String(cents / 100) : "");

/**
 * Studios: inline add row at the top, tap a row to edit it in place, archive
 * instead of delete (logs and invoices keep their history).
 */
export default function Studios() {
  const router = useRouter();
  const c = useColors();
  const studios = useStudios();
  const upsert = useUpsertStudio();
  const archive = useArchiveStudio();
  const [draft, setDraft] = useState<Draft>({ name: "", euros: "", brand: "generic" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [edit, setEdit] = useState<Draft>({ name: "", euros: "", brand: "generic" });
  const [error, setError] = useState<string | null>(null);

  async function add() {
    if (!draft.name.trim()) return;
    setError(null);
    try {
      await upsert.mutateAsync({ name: draft.name.trim(), pay_rate_cents: toCents(draft.euros), currency: "EUR", reformer_brand: draft.brand });
      setDraft({ name: "", euros: "", brand: "generic" });
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function startEdit(s: Studio) {
    setEditingId(s.id);
    setEdit({ name: s.name, euros: fromCents(s.pay_rate_cents), brand: s.reformer_brand });
  }

  async function saveEdit(s: Studio) {
    if (!edit.name.trim()) return;
    setError(null);
    try {
      await upsert.mutateAsync({ ...s, name: edit.name.trim(), pay_rate_cents: toCents(edit.euros), reformer_brand: edit.brand });
      setEditingId(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function archiveStudio(s: Studio) {
    setError(null);
    try {
      await archive.mutateAsync(s.id);
      setEditingId(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: Spacing.xxl }} showsVerticalScrollIndicator={false}>
        <Row style={{ paddingVertical: Spacing.md, gap: 4 }}>
          <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back" style={{ minHeight: 44, minWidth: 32, justifyContent: "center" }}>
            <Ionicons name="chevron-back" size={22} color={c.text} />
          </Pressable>
          <Text variant="title">Studios</Text>
        </Row>

        {/* Inline add row */}
        <Eyebrow>Add a studio</Eyebrow>
        <Spacer size="xs" />
        <View style={[styles.addBox, { borderColor: c.border, backgroundColor: c.surface }]}>
          <Row>
            <Input placeholder="Studio name" value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} autoCapitalize="words" style={[styles.bare, { flex: 1.6 }]} returnKeyType="next" />
            <View style={[styles.vrule, { backgroundColor: c.border }]} />
            <Text tone="textSecondary">€</Text>
            <Input placeholder="per class" keyboardType="decimal-pad" value={draft.euros} onChangeText={(euros) => setDraft({ ...draft, euros })} style={[styles.bare, { flex: 1 }]} onSubmitEditing={add} returnKeyType="done" />
          </Row>
          <Rule style={{ marginVertical: Spacing.sm }} />
          <Row style={{ flexWrap: "wrap", gap: 6 }}>
            {BRANDS.map((b) => (
              <Chip key={b.id} label={b.label} on={draft.brand === b.id} onPress={() => setDraft({ ...draft, brand: b.id })} />
            ))}
          </Row>
          <Button title="Add studio" onPress={add} loading={upsert.isPending && !editingId} disabled={!draft.name.trim()} style={{ minHeight: 44, marginTop: Spacing.sm }} />
        </View>
        {error ? (
          <Text variant="small" tone="danger" style={{ marginTop: Spacing.sm }}>
            {error}
          </Text>
        ) : null}

        <Spacer size="xl" />
        <Eyebrow>Where you teach</Eyebrow>
        <Spacer size="xs" />
        {studios.data?.length === 0 ? (
          <Text tone="textSecondary" style={{ paddingVertical: Spacing.md }}>
            No studios yet. Add one above and pay will be worked out every time you log a class.
          </Text>
        ) : null}
        {(studios.data ?? []).map((s) => {
          const open = editingId === s.id;
          return (
            <View key={s.id} style={[styles.row, { borderBottomColor: c.border }]}>
              {open ? (
                <View style={{ paddingVertical: Spacing.sm, gap: Spacing.sm }}>
                  <Input value={edit.name} onChangeText={(name) => setEdit({ ...edit, name })} placeholder="Studio name" autoFocus autoCapitalize="words" />
                  <Row>
                    <Text tone="textSecondary" style={{ width: 24, textAlign: "center" }}>
                      €
                    </Text>
                    <Input value={edit.euros} onChangeText={(euros) => setEdit({ ...edit, euros })} placeholder="per class" keyboardType="decimal-pad" style={{ flex: 1 }} />
                  </Row>
                  <Row style={{ flexWrap: "wrap", gap: 6 }}>
                    {BRANDS.map((b) => (
                      <Chip key={b.id} label={b.label} on={edit.brand === b.id} onPress={() => setEdit({ ...edit, brand: b.id })} />
                    ))}
                  </Row>
                  <Row style={{ justifyContent: "space-between", marginTop: Spacing.xs }}>
                    <Button title="Archive" kind="danger" onPress={() => archiveStudio(s)} loading={archive.isPending} style={{ minHeight: 40, paddingHorizontal: Spacing.sm }} />
                    <Row>
                      <Button title="Cancel" kind="ghost" onPress={() => setEditingId(null)} style={{ minHeight: 40, paddingHorizontal: Spacing.sm }} />
                      <Button title="Save" onPress={() => saveEdit(s)} loading={upsert.isPending && editingId === s.id} disabled={!edit.name.trim()} style={{ minHeight: 40 }} />
                    </Row>
                  </Row>
                </View>
              ) : (
                <Pressable onPress={() => startEdit(s)} accessibilityRole="button" accessibilityLabel={`Edit ${s.name}`} style={({ pressed }) => [{ opacity: pressed ? 0.6 : 1 }]}>
                  <Row style={{ paddingVertical: 14 }}>
                    <Text style={{ color: c.brass, fontSize: 8 }}>◆</Text>
                    <View style={{ flex: 1 }}>
                      <Text variant="bodyStrong">{s.name}</Text>
                      <Text variant="small" tone="textMuted">
                        {brandLabel(s.reformer_brand)} reformer
                      </Text>
                    </View>
                    <Text style={{ fontFamily: Fonts.serif, fontSize: 22 }}>{formatMoney(s.pay_rate_cents, s.currency)}</Text>
                    <Ionicons name="chevron-forward" size={14} color={c.textMuted} />
                  </Row>
                </Pressable>
              )}
            </View>
          );
        })}
        {studios.data?.length ? (
          <Text variant="small" tone="textMuted" style={{ marginTop: Spacing.md }}>
            Tap a studio to change its name, pay or reformers. Archiving hides it but keeps every logged class and invoice.
          </Text>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  addBox: { borderWidth: StyleSheet.hairlineWidth, borderRadius: Radius.md, padding: Spacing.sm, paddingLeft: Spacing.md },
  bare: { backgroundColor: "transparent", borderWidth: 0, paddingHorizontal: 0, minHeight: 44 },
  vrule: { width: StyleSheet.hairlineWidth, height: 24, marginHorizontal: Spacing.xs },
  row: { borderBottomWidth: StyleSheet.hairlineWidth },
});
