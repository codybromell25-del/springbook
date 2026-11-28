import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, Switch } from "react-native";

import { Button, Input, Row, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Spacing } from "@/constants/theme";
import { useProfile, useUpdateProfile, type Profile } from "@/lib/data";

/** What appears on invoices. VAT is OFF by default — a non-registered trader must not show VAT. */
export default function InvoiceDetails() {
  const router = useRouter();
  const profile = useProfile();
  if (!profile.data) return <Screen />;
  return <Form key={profile.data.id} initial={profile.data} onDone={() => router.back()} />;
}

function Form({ initial, onDone }: { initial: Profile; onDone: () => void }) {
  const c = useColors();
  const update = useUpdateProfile();
  const [p, setP] = useState(initial);
  const set = (k: keyof Profile) => (v: string) => setP({ ...p, [k]: v });

  async function save() {
    await update.mutateAsync({
      full_name: p.full_name,
      trading_name: p.trading_name,
      address: p.address,
      iban: p.iban,
      bic: p.bic,
      vat_registered: p.vat_registered,
      vat_number: p.vat_registered ? p.vat_number : null,
      invoice_prefix: p.invoice_prefix || "SN",
    });
    onDone();
  }

  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: Spacing.xxl }}>
        <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
          <Button title="Cancel" kind="ghost" onPress={onDone} style={{ minHeight: 44 }} />
          <Button title="Save" onPress={save} loading={update.isPending} style={{ minHeight: 44 }} />
        </Row>
        <Text variant="title">Invoice details</Text>
        <Spacer />
        <Field label="Your name" value={p.full_name} onChange={set("full_name")} placeholder="Catherine Keon" />
        <Field label="Trading name (optional)" value={p.trading_name} onChange={set("trading_name")} placeholder="Keon Pilates" />
        <Field label="Address" value={p.address} onChange={set("address")} placeholder="12 Example Street, Dublin 2" multiline />
        <Field label="IBAN" value={p.iban} onChange={set("iban")} placeholder="IE29 AIBK 9311 5212 3456 78" autoCapitalize="characters" />
        <Field label="BIC" value={p.bic} onChange={set("bic")} placeholder="AIBKIE2D" autoCapitalize="characters" />
        <Field label="Invoice number prefix" value={p.invoice_prefix} onChange={set("invoice_prefix")} placeholder="SN" autoCapitalize="characters" />
        <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
          <Text>VAT registered</Text>
          <Switch value={p.vat_registered} onValueChange={(vat_registered) => setP({ ...p, vat_registered })} trackColor={{ true: c.accent }} />
        </Row>
        {p.vat_registered ? (
          <Field label="VAT number" value={p.vat_number} onChange={set("vat_number")} placeholder="IE1234567T" autoCapitalize="characters" />
        ) : (
          <Text variant="small" tone="textMuted">
            Invoices will say &ldquo;Not registered for VAT&rdquo;. Only switch this on if you are registered — showing VAT when you aren&apos;t makes you liable for it.
          </Text>
        )}
      </ScrollView>
    </Screen>
  );
}

function Field({
  label,
  value,
  onChange,
  multiline,
  ...rest
}: { label: string; value: string | null; onChange: (v: string) => void; multiline?: boolean; placeholder?: string; autoCapitalize?: "none" | "characters" | "words" | "sentences" }) {
  return (
    <>
      <Text variant="small" tone="textSecondary">{label}</Text>
      <Spacer size="xs" />
      <Input value={value ?? ""} onChangeText={onChange} multiline={multiline} {...rest} style={multiline ? { minHeight: 72, paddingTop: Spacing.sm } : undefined} />
      <Spacer />
    </>
  );
}
