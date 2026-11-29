import * as Print from "expo-print";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useMemo, useState } from "react";
import { ScrollView } from "react-native";

import { Button, Card, Row, Screen, Spacer, Text, Eyebrow } from "@/components/ui";
import { Spacing } from "@/constants/theme";
import { formatMoney, isBillable, monthRange, sessionValue, useClassLogs, useCreateInvoice, useInvoices, useMarkInvoicePaid, useProfile, useStudios, type Invoice } from "@/lib/data";
import { invoiceHtml } from "@/lib/invoice-html";

/**
 * One-tap invoice: shows this month's un-invoiced classes for a studio,
 * creates the invoice and shares the PDF. Also lists past invoices for the studio.
 */
export default function InvoiceScreen() {
  const { studioId } = useLocalSearchParams<{ studioId: string }>();
  const router = useRouter();
  const studios = useStudios();
  const profile = useProfile();
  const logs = useClassLogs();
  const invoices = useInvoices();
  const create = useCreateInvoice();
  const markPaid = useMarkInvoicePaid();
  const [busy, setBusy] = useState<string | null>(null);

  const studio = studios.data?.find((s) => s.id === studioId);
  const range = monthRange();
  // Only taught sessions (and cancellations with a fee) are invoiced — never planned ones.
  const pending = useMemo(
    () =>
      (logs.data ?? []).filter((l) => {
        const when = l.scheduled_at ?? l.taught_at;
        return l.studio_id === studioId && !l.invoice_id && isBillable(l) && when >= range.from && when < range.to;
      }),
    [logs.data, studioId, range.from, range.to]
  );
  const pendingTotal = pending.reduce((s, l) => s + sessionValue(l), 0);
  const past = (invoices.data ?? []).filter((i) => i.studio_id === studioId);
  const missingDetails = !profile.data?.full_name || !profile.data?.iban;

  async function sharePdf(inv: Invoice) {
    if (!studio || !profile.data) return;
    setBusy(inv.id);
    try {
      const invLogs = (logs.data ?? []).filter((l) => l.invoice_id === inv.id);
      const { uri } = await Print.printToFileAsync({ html: invoiceHtml(inv, studio, invLogs, profile.data) });
      await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: `Invoice ${inv.number}` });
    } finally {
      setBusy(null);
    }
  }

  async function createAndShare() {
    if (!studio) return;
    const inv = await create.mutateAsync({ studio, logs: pending, periodStart: new Date(range.from), periodEnd: new Date(new Date(range.to).getTime() - 1) });
    // logs cache is invalidated; build the PDF from the ones we just invoiced
    if (!profile.data) return;
    setBusy(inv.id);
    try {
      const { uri } = await Print.printToFileAsync({ html: invoiceHtml(inv, studio, pending, profile.data) });
      await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: `Invoice ${inv.number}` });
    } finally {
      setBusy(null);
    }
  }

  const monthName = new Date().toLocaleString("en-IE", { month: "long" });

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: Spacing.xxl }}>
        <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
          <Button title="‹ Money" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44 }} />
        </Row>
        <Text variant="title">{studio?.name ?? "…"}</Text>
        <Text tone="textSecondary">Invoice for {monthName}</Text>
        <Spacer />

        <Card>
          <Row style={{ justifyContent: "space-between" }}>
            <Text variant="bodyStrong">{pending.length} taught, not yet invoiced</Text>
            <Text variant="heading">{formatMoney(pendingTotal, studio?.currency)}</Text>
          </Row>
          {pending.slice(0, 6).map((l) => (
            <Text key={l.id} variant="small" tone="textSecondary">
              {new Date(l.scheduled_at ?? l.taught_at).toLocaleString("en-IE", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} ·{" "}
              {l.status === "cancelled" ? "Cancellation fee" : `${l.length_min} min`} · {formatMoney(sessionValue(l), l.currency)}
            </Text>
          ))}
          {pending.length > 6 ? <Text variant="small" tone="textMuted">+{pending.length - 6} more</Text> : null}
          <Spacer size="sm" />
          {missingDetails ? (
            <Button title="Add your name & IBAN first" kind="secondary" onPress={() => router.push("/(tabs)/settings/invoice-details")} />
          ) : (
            <Button title="Create invoice & share PDF" onPress={createAndShare} loading={create.isPending} disabled={pending.length === 0} />
          )}
        </Card>
        <Spacer size="lg" />

        {past.length ? (
          <>
            <Eyebrow>Past invoices</Eyebrow>
            <Spacer size="sm" />
            {past.map((inv) => (
              <Card key={inv.id} style={{ marginBottom: Spacing.sm }}>
                <Row style={{ justifyContent: "space-between" }}>
                  <Text variant="bodyStrong">{inv.number}</Text>
                  <Text variant="bodyStrong">{formatMoney(inv.total_cents, inv.currency)}</Text>
                </Row>
                <Text variant="small" tone="textMuted">
                  {new Date(inv.issued_at).toLocaleDateString("en-IE")} · {inv.status === "paid" ? "Paid" : inv.status === "sent" ? "Sent — awaiting payment" : inv.status}
                </Text>
                <Spacer size="sm" />
                <Row>
                  <Button title="Share PDF" kind="secondary" style={{ flex: 1, minHeight: 44 }} onPress={() => sharePdf(inv)} loading={busy === inv.id} />
                  {inv.status !== "paid" ? (
                    <Button title="Mark paid" style={{ flex: 1, minHeight: 44 }} onPress={() => markPaid.mutate(inv)} loading={markPaid.isPending} />
                  ) : null}
                </Row>
              </Card>
            ))}
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
